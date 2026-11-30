import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  anyItem,
  completeTasks,
  descriptionContainsAny,
  noteItems,
  specificationForAttributes,
  starredItems,
} from '../../src/domain/specification.ts';
import { note, task } from './support.ts';

const done = task(1, { description: 'Write Tests' });
done.check();
const started = task(2, { description: 'Review PR' });
started.begin();
const pending = task(3, { isStarred: true });
const memo = note(4, { isStarred: true });
const all = [done, started, pending, memo];

function select(attributes: string[]): number[] {
  const specification = specificationForAttributes(attributes);
  return all.filter((item) => specification.isSatisfiedBy(item)).map((item) => item.id);
}

test('each attribute synonym selects the same items', () => {
  for (const name of ['done', 'checked', 'complete']) assert.deepEqual(select([name]), [1]);
  for (const name of ['progress', 'started', 'begun']) assert.deepEqual(select([name]), [2]);
  for (const name of ['pending', 'unchecked', 'incomplete']) assert.deepEqual(select([name]), [2, 3]);
  for (const name of ['todo', 'task', 'tasks']) assert.deepEqual(select([name]), [1, 2, 3]);
  for (const name of ['note', 'notes']) assert.deepEqual(select([name]), [4]);
  for (const name of ['star', 'starred']) assert.deepEqual(select([name]), [3, 4]);
});

test('attributes are combined with AND and unknown ones are ignored', () => {
  assert.deepEqual(select(['starred', 'task']), [3]);
  assert.deepEqual(select(['unknown']), [1, 2, 3, 4]);
});

test('specifications can be composed directly', () => {
  assert.equal(starredItems.and(noteItems).isSatisfiedBy(memo), true);
  assert.equal(completeTasks.and(starredItems).isSatisfiedBy(done), false);
  assert.equal(anyItem.isSatisfiedBy(memo), true);
});

test('search is case-insensitive and matches any term', () => {
  const specification = descriptionContainsAny(['tests', 'REVIEW']);
  assert.deepEqual(all.filter((item) => specification.isSatisfiedBy(item)).map((item) => item.id), [1, 2]);
  assert.equal(descriptionContainsAny([]).isSatisfiedBy(done), false);
});

test('filters do not mutate the source collection', () => {
  select(['done']);
  assert.equal(all.length, 4);
});
