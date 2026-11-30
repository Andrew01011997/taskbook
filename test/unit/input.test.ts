import assert from 'node:assert/strict';
import { test } from 'node:test';
import { boardName, parseNewItem, parseTarget, validateIds } from '../../src/application/input.ts';
import { TaskbookError } from '../../src/domain/errors.ts';
import { InMemoryItemRepository } from '../../src/domain/item-repository.ts';
import { task } from './support.ts';

const repository = new InMemoryItemRepository([task(1), task(2), task(10)]);

function errorCode(fn: () => unknown): string | undefined {
  try {
    fn();
  } catch (error) {
    if (error instanceof TaskbookError) {
      return error.code;
    }
    throw error;
  }
  return undefined;
}

test('parses boards, priority and description of a new item', () => {
  assert.deepEqual(parseNewItem(['@coding', '@reviews', 'Review', 'PR', '#42', 'p:2']), {
    boards: ['@coding', '@reviews'],
    description: 'Review PR #42',
    priority: 2,
  });
});

test('uses My Board and normal priority by default; a lone @ is part of the text', () => {
  assert.deepEqual(parseNewItem(['Meet', '@', 'noon']), { boards: ['My Board'], description: 'Meet @ noon', priority: 1 });
});

test('first priority token wins', () => {
  assert.equal(parseNewItem(['x', 'p:3', 'p:2']).priority, 3);
});

test('fix D1: item without description is rejected', () => {
  assert.equal(errorCode(() => parseNewItem([])), 'missing-description');
  assert.equal(errorCode(() => parseNewItem(['p:3'])), 'missing-description');
  assert.equal(errorCode(() => parseNewItem(['@board'])), 'missing-description');
});

test('validates ids and removes duplicates', () => {
  assert.deepEqual(validateIds(['2', '1', '2'], repository), [2, 1]);
  assert.equal(errorCode(() => validateIds([], repository)), 'missing-id');
  assert.equal(errorCode(() => validateIds(['3'], repository)), 'invalid-id');
  assert.equal(errorCode(() => validateIds(['abc'], repository)), 'invalid-id');
  assert.equal(errorCode(() => validateIds(['1.5'], repository)), 'invalid-id');
});

test('fix D4: target id is a number, not an array', () => {
  assert.deepEqual(parseTarget(['@10', 'new', 'text'], repository), { id: 10, rest: ['new', 'text'] });
});

test('target errors follow the original order of checks', () => {
  assert.equal(errorCode(() => parseTarget(['text'], repository)), 'missing-id');
  assert.equal(errorCode(() => parseTarget(['@1', '@2'], repository)), 'invalid-ids-number');
  assert.equal(errorCode(() => parseTarget(['@'], repository)), 'missing-id');
  assert.equal(errorCode(() => parseTarget(['@99'], repository)), 'invalid-id');
});

test('myboard is an alias of My Board', () => {
  assert.equal(boardName('myboard'), 'My Board');
  assert.equal(boardName('coding'), '@coding');
});
