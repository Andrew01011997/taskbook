// Golden-master тест: поточна реалізація має поводитися так само, як оригінал 0.3.0.
// Єдина ручна правка еталона: вивід --version (1.0.0 замість 0.3.0) після реінжинірингу.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { runScenario, type StepSnapshot } from './harness.ts';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', '..');
const entry = path.resolve(root, process.env.TASKBOOK_ENTRY ?? 'dist/cli.js');
const golden = JSON.parse(fs.readFileSync(path.join(here, 'golden.json'), 'utf8')) as StepSnapshot[];
const actual = runScenario(entry);

test('scenario has the same number of steps', () => {
  assert.equal(actual.length, golden.length);
});

for (const expected of golden) {
  test(`step ${expected.step}: tb ${expected.args.join(' ')}`, () => {
    const current = actual.find((snapshot) => snapshot.step === expected.step);
    assert.ok(current, 'step was not executed');
    assert.equal(current.status, expected.status, 'exit code');
    assert.equal(current.stdout, expected.stdout, 'stdout');
    assert.equal(current.stderr, expected.stderr, 'stderr');
    assert.deepEqual(current.files, expected.files, 'stored data');
  });
}
