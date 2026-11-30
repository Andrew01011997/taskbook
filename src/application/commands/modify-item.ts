// Зміна одного елемента, заданого як «@id»: опис, дошки, пріоритет.
import { TaskbookError } from '../../domain/errors.ts';
import { isTask } from '../../domain/item.ts';
import { parsePriority } from '../../domain/priority.ts';
import type { Command, CommandContext, OptionDescriptor } from '../command.ts';
import { boardName, parseTarget } from '../input.ts';

export class EditCommand implements Command {
  readonly key = 'edit';
  readonly option: OptionDescriptor = {
    flag: 'edit',
    alias: 'e',
    description: 'Edit item description',
    examples: ['--edit @3 Merge PR #42'],
  };

  execute(input: readonly string[], { items, output }: CommandContext): void {
    const { id, rest } = parseTarget(input, items);
    const description = rest.join(' ');
    if (description.length === 0) {
      throw new TaskbookError('missing-description');
    }

    items.find(id)?.rename(description);
    items.save();
    output.edited(id);
  }
}

export class MoveCommand implements Command {
  readonly key = 'move';
  readonly option: OptionDescriptor = {
    flag: 'move',
    alias: 'm',
    description: 'Move item between boards',
    examples: ['--move @1 cooking'],
  };

  execute(input: readonly string[], { items, output }: CommandContext): void {
    const { id, rest } = parseTarget(input, items);
    const boards = [...new Set(rest.map(boardName))];
    if (boards.length === 0) {
      throw new TaskbookError('missing-boards');
    }

    items.find(id)?.moveTo(boards);
    items.save();
    output.moved(id, boards);
  }
}

export class PriorityCommand implements Command {
  readonly key = 'priority';
  readonly option: OptionDescriptor = {
    flag: 'priority',
    alias: 'p',
    description: 'Update priority of task',
    examples: ['--priority @3 2'],
  };

  execute(input: readonly string[], { items, output }: CommandContext): void {
    const level = input.find((token) => token === '1' || token === '2' || token === '3');
    const priority = parsePriority(level);
    if (priority === undefined) {
      throw new TaskbookError('invalid-priority');
    }

    const { id } = parseTarget(input, items);
    const item = items.find(id);
    // Виправлення Д7: оригінал записував поле priority і в нотатку.
    if (item && isTask(item)) {
      item.prioritize(priority);
    }
    items.save();
    output.prioritized(id, priority);
  }
}
