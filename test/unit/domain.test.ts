import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { boardsOf, datesOf, groupByBoard, groupByDate } from '../../src/domain/grouping.ts';
import { itemFromStored } from '../../src/domain/item-factory.ts';
import { Note, Task, isTask } from '../../src/domain/item.ts';
import { parsePriority, parsePriorityToken } from '../../src/domain/priority.ts';
import { isGroupComplete, statisticsOf } from '../../src/domain/statistics.ts';
import { COMPLETE, IN_PROGRESS, PENDING, TaskState } from '../../src/domain/task-state.ts';
import { note, task } from './support.ts';

describe('TaskState (State pattern)', () => {
  test('check toggles between complete and pending', () => {
    assert.equal(PENDING.check(), COMPLETE);
    assert.equal(IN_PROGRESS.check(), COMPLETE);
    assert.equal(COMPLETE.check(), PENDING);
  });

  test('begin toggles between in progress and pending, and reopens complete tasks', () => {
    assert.equal(PENDING.begin(), IN_PROGRESS);
    assert.equal(IN_PROGRESS.begin(), PENDING);
    assert.equal(COMPLETE.begin(), IN_PROGRESS);
  });

  test('restores state from stored flags', () => {
    assert.equal(TaskState.from(false, false), PENDING);
    assert.equal(TaskState.from(false, true), IN_PROGRESS);
    assert.equal(TaskState.from(true, false), COMPLETE);
  });
});

describe('Item model', () => {
  test('task keeps state transitions inside the model', () => {
    const item = task(1);
    assert.equal(item.begin(), true);
    assert.equal(item.inProgress, true);
    assert.equal(item.check(), true);
    assert.deepEqual([item.isComplete, item.inProgress], [true, false]);
    assert.equal(item.check(), false);
    assert.equal(item.isComplete, false);
  });

  test('star toggles for any item', () => {
    const item = note(1);
    assert.equal(item.toggleStar(), true);
    assert.equal(item.toggleStar(), false);
  });

  test('serializes in the original storage format with numeric priority', () => {
    const item = task(3, { priority: 2, boards: ['@coding'] });
    assert.deepEqual(Object.keys(item.toJSON()), [
      '_id', '_date', '_timestamp', 'description', 'isStarred', 'boards', '_isTask', 'isComplete', 'inProgress', 'priority',
    ]);
    assert.equal(item.toJSON().priority, 2);
    assert.deepEqual(Object.keys(note(4).toJSON()), ['_id', '_date', '_timestamp', 'description', 'isStarred', 'boards', '_isTask']);
  });
});

describe('itemFromStored (factory)', () => {
  test('restores tasks with string priority from old files', () => {
    const item = itemFromStored(
      { _id: 7, _date: 'Thu Jan 15 2026', _timestamp: 1, description: 'x', boards: ['@a'], _isTask: true, isComplete: false, inProgress: true, priority: '3' },
      7,
    );
    assert.ok(item instanceof Task);
    assert.equal(item.priority, 3);
    assert.equal(item.inProgress, true);
  });

  test('restores notes and ignores a stray priority field', () => {
    const item = itemFromStored({ _isTask: false, description: 'n', boards: [], priority: '3' }, 2);
    assert.ok(item instanceof Note);
    assert.equal(isTask(item), false);
    assert.equal(item.id, 2);
  });
});

describe('priority', () => {
  test('parses only 1, 2 and 3', () => {
    assert.equal(parsePriority('2'), 2);
    assert.equal(parsePriority(3), 3);
    assert.equal(parsePriority('5'), undefined);
    assert.equal(parsePriority(undefined), undefined);
  });

  test('recognizes p:N tokens', () => {
    assert.equal(parsePriorityToken('p:3'), 3);
    assert.equal(parsePriorityToken('p:4'), undefined);
    assert.equal(parsePriorityToken('xp:2'), undefined);
  });
});

describe('grouping', () => {
  const items = [
    task(1, { boards: ['@b'] }),
    task(2, { boards: ['My Board', '@a'], date: 'Fri Jan 16 2026' }),
    note(3, { boards: ['@a', '@b'] }),
  ];

  test('My Board is always the first board', () => {
    assert.deepEqual(boardsOf(items), ['My Board', '@b', '@a']);
  });

  test('groups follow the order of first appearance', () => {
    const groups = groupByBoard(items, boardsOf(items));
    assert.deepEqual([...groups.keys()], ['@b', 'My Board', '@a']);
    assert.deepEqual(groups.get('@a')?.map((item) => item.id), [2, 3]);
  });

  test('groups by creation date', () => {
    assert.deepEqual(datesOf(items), ['Thu Jan 15 2026', 'Fri Jan 16 2026']);
    assert.deepEqual([...groupByDate(items).keys()], ['Thu Jan 15 2026', 'Fri Jan 16 2026']);
  });
});

describe('statistics', () => {
  test('counts tasks by state and notes separately', () => {
    const done = task(1);
    done.check();
    const started = task(2);
    started.begin();
    const stats = statisticsOf([done, started, task(3), note(4)]);
    assert.deepEqual(stats, { percent: 33, complete: 1, inProgress: 1, pending: 1, notes: 1 });
  });

  test('empty collection has 0%', () => {
    assert.equal(statisticsOf([]).percent, 0);
  });

  test('group is complete only when all tasks are done and there are no notes', () => {
    const done = task(1);
    done.check();
    assert.equal(isGroupComplete([done]), true);
    assert.equal(isGroupComplete([done, note(2)]), false);
    assert.equal(isGroupComplete([done, task(3)]), false);
  });
});
