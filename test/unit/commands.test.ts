import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { CommandRegistry } from '../../src/application/command-registry.ts';
import { createCommandRegistry } from '../../src/application/commands.ts';
import { CreateNoteCommand, CreateTaskCommand } from '../../src/application/commands/create-item.ts';
import { ClearCommand, CopyCommand, DeleteCommand, RestoreCommand } from '../../src/application/commands/manage-items.ts';
import { EditCommand, MoveCommand, PriorityCommand } from '../../src/application/commands/modify-item.ts';
import { BeginCommand, CheckCommand, StarCommand } from '../../src/application/commands/toggle-items.ts';
import { ArchiveViewCommand, BoardViewCommand, FindCommand, ListCommand, TimelineCommand } from '../../src/application/commands/view-items.ts';
import { Taskbook } from '../../src/application/taskbook.ts';
import { TaskbookError } from '../../src/domain/errors.ts';
import { Note, Task } from '../../src/domain/item.ts';
import { NOW, createContext, note, task } from './support.ts';

describe('CommandRegistry', () => {
  const registry = createCommandRegistry();

  test('falls back to the board view', () => {
    assert.ok(registry.resolve({}) instanceof BoardViewCommand);
    assert.ok(registry.resolve({ unknown: true }) instanceof BoardViewCommand);
  });

  test('keeps the original precedence when several flags are given', () => {
    assert.ok(registry.resolve({ task: true, archive: true }) instanceof ArchiveViewCommand);
    assert.ok(registry.resolve({ check: true, begin: true }) instanceof CheckCommand);
    assert.ok(registry.resolve({ clear: true, move: true }) instanceof MoveCommand);
  });

  test('every command has a unique flag and alias', () => {
    const options = registry.all().map((command) => command.option);
    const flags = options.map((option) => option.flag);
    const aliases = options.flatMap((option) => (option.alias ? [option.alias] : []));
    assert.equal(new Set(flags).size, flags.length);
    assert.equal(new Set(aliases).size, aliases.length);
  });

  test('a new command needs only registration', () => {
    const custom = { key: 'custom', option: { flag: 'custom', description: '', examples: [] }, execute: () => {} };
    const extended = new CommandRegistry([custom], new BoardViewCommand());
    assert.equal(extended.resolve({ custom: true }), custom);
  });
});

describe('create commands (Factory Method)', () => {
  test('task gets next id, priority and current date', () => {
    const context = createContext([task(4)]);
    new CreateTaskCommand().execute(['@home', 'Clean', 'p:3'], context);
    const created = context.items.find(5);
    assert.ok(created instanceof Task);
    assert.equal(created.priority, 3);
    assert.deepEqual(created.boards, ['@home']);
    assert.equal(created.timestamp, NOW.getTime());
    assert.equal(context.items.saves, 1);
    assert.deepEqual(context.output.calls, [['created', 5]]);
  });

  test('note drops priority tokens from the text', () => {
    const context = createContext();
    new CreateNoteCommand().execute(['Idea', 'p:2'], context);
    const created = context.items.find(1);
    assert.ok(created instanceof Note);
    assert.equal(created.description, 'Idea');
  });
});

describe('toggle commands (Template Method)', () => {
  test('check ignores notes and reports checked and unchecked ids separately', () => {
    const done = task(2);
    done.check();
    const context = createContext([task(1), done, note(3)]);
    new CheckCommand().execute(['1', '2', '3'], context);
    assert.deepEqual(context.output.calls, [['toggled', 'check', [1], [2]]]);
  });

  test('begin pauses a started task', () => {
    const started = task(1);
    started.begin();
    const context = createContext([started, task(2)]);
    new BeginCommand().execute(['1', '2'], context);
    assert.deepEqual(context.output.calls, [['toggled', 'begin', [2], [1]]]);
  });

  test('star works for notes too', () => {
    const context = createContext([note(1)]);
    new StarCommand().execute(['1'], context);
    assert.equal(context.items.find(1)?.isStarred, true);
  });

  test('nothing is saved when ids are invalid', () => {
    const context = createContext([task(1)]);
    assert.throws(() => new CheckCommand().execute(['1', '9'], context), TaskbookError);
    assert.equal(context.items.saves, 0);
    assert.equal(context.items.find(1)?.isStarred, false);
  });
});

describe('modify commands', () => {
  test('edit replaces the description', () => {
    const context = createContext([task(1)]);
    new EditCommand().execute(['@1', 'New', 'text'], context);
    assert.equal(context.items.find(1)?.description, 'New text');
    assert.deepEqual(context.output.calls, [['edited', 1]]);
  });

  test('edit without text fails', () => {
    assert.throws(() => new EditCommand().execute(['@1'], createContext([task(1)])), { code: 'missing-description' });
  });

  test('move de-duplicates boards and maps myboard', () => {
    const context = createContext([task(1)]);
    new MoveCommand().execute(['@1', 'myboard', 'coding', 'coding'], context);
    assert.deepEqual(context.items.find(1)?.boards, ['My Board', '@coding']);
    assert.throws(() => new MoveCommand().execute(['@1'], context), { code: 'missing-boards' });
  });

  test('priority accepts only 1-3 and is checked before the target', () => {
    const context = createContext([task(1)]);
    new PriorityCommand().execute(['@1', '3'], context);
    const updated = context.items.find(1);
    assert.ok(updated instanceof Task);
    assert.equal(updated.priority, 3);
    assert.throws(() => new PriorityCommand().execute(['@1', '5'], context), { code: 'invalid-priority' });
    assert.throws(() => new PriorityCommand().execute(['@9'], context), { code: 'invalid-priority' });
  });

  test('fix D7: priority is not written to notes', () => {
    const context = createContext([note(1)]);
    new PriorityCommand().execute(['@1', '2'], context);
    assert.equal('priority' in (context.items.find(1)?.toJSON() ?? {}), false);
  });
});

describe('archive commands', () => {
  test('delete moves items to the archive with new ids', () => {
    const context = createContext([task(1), task(2), task(3)], [note(1)]);
    new DeleteCommand().execute(['3', '1', '3'], context);
    assert.deepEqual(context.items.all().map((item) => item.id), [2]);
    assert.deepEqual(context.archive.all().map((item) => [item.id, item.description]), [
      [1, 'note 1'],
      [2, 'task 3'],
      [3, 'task 1'],
    ]);
    assert.deepEqual(context.output.calls, [['deleted', [3, 1]]]);
  });

  test('restore validates ids against the archive', () => {
    const context = createContext([task(1)], [task(1, { description: 'old' })]);
    assert.throws(() => new RestoreCommand().execute(['2'], context), { code: 'invalid-id' });
    new RestoreCommand().execute(['1'], context);
    assert.equal(context.items.find(2)?.description, 'old');
    assert.equal(context.archive.all().length, 0);
  });

  test('clear archives only complete tasks and is silent when there are none', () => {
    const done = task(2);
    done.check();
    const context = createContext([task(1), done, note(3)]);
    new ClearCommand().execute([], context);
    assert.deepEqual(context.items.all().map((item) => item.id), [1, 3]);
    assert.deepEqual(context.output.calls, [['deleted', [2]]]);

    const empty = createContext([task(1)]);
    new ClearCommand().execute([], empty);
    assert.deepEqual(empty.output.calls, []);
  });

  test('copy writes descriptions to the clipboard', () => {
    const context = createContext([task(1), task(2)]);
    new CopyCommand().execute(['2', '1'], context);
    assert.deepEqual(context.copiedText, ['task 2\ntask 1']);
    assert.deepEqual(context.output.calls, [['copied', [2, 1]]]);
  });
});

describe('view commands', () => {
  const items = () => {
    const done = task(1, { boards: ['@coding'] });
    done.check();
    return [done, task(2, { isStarred: true }), note(3, { boards: ['@coding'], description: 'Coding notes' })];
  };

  test('board view shows groups and statistics', () => {
    const context = createContext(items());
    new BoardViewCommand().execute([], context);
    assert.deepEqual(context.output.calls[0], ['showBoards', { '@coding': [1, 3], 'My Board': [2] }]);
    assert.equal(context.output.calls[1]?.[0], 'showStatistics');
  });

  test('timeline and archive use date groups', () => {
    const context = createContext(items(), [task(7)]);
    new TimelineCommand().execute([], context);
    new ArchiveViewCommand().execute([], context);
    assert.deepEqual(context.output.calls.map((call) => call[0]), ['showTimeline', 'showStatistics', 'showTimeline']);
    assert.deepEqual(context.output.calls[2], ['showTimeline', { [NOW.toDateString()]: [7] }]);
  });

  test('find matches descriptions without statistics', () => {
    const context = createContext(items());
    new FindCommand().execute(['coding'], context);
    assert.deepEqual(context.output.calls, [['showBoards', { '@coding': [3] }]]);
  });

  test('list combines boards and attributes', () => {
    const context = createContext(items());
    new ListCommand().execute(['coding', 'notes'], context);
    assert.deepEqual(context.output.calls[0], ['showBoards', { '@coding': [3] }]);
    new ListCommand().execute(['myboard', 'starred'], context);
    assert.deepEqual(context.output.calls[2], ['showBoards', { 'My Board': [2] }]);
  });
});

test('Taskbook facade runs the resolved command', () => {
  const context = createContext();
  new Taskbook(createCommandRegistry(), context).run({ task: true }, ['Hello']);
  assert.equal(context.items.find(1)?.description, 'Hello');
});
