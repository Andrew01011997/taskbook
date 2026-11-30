import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, describe, test } from 'node:test';
import { createCommandRegistry } from '../../src/application/commands.ts';
import { GLOBAL_OPTIONS, buildHelp } from '../../src/cli/help.ts';
import { Task } from '../../src/domain/item.ts';
import { DEFAULT_CONFIG, FileConfigProvider } from '../../src/infrastructure/file-config.ts';
import { JsonFileItemRepository } from '../../src/infrastructure/json-file-repository.ts';
import { resolveTaskbookDirectory } from '../../src/infrastructure/taskbook-directory.ts';
import { TaskbookWorkspace } from '../../src/infrastructure/workspace.ts';
import { note, task } from './support.ts';

const sandboxes: string[] = [];
function sandbox(): string {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'taskbook-unit-'));
  sandboxes.push(directory);
  return directory;
}
after(() => sandboxes.forEach((directory) => fs.rmSync(directory, { recursive: true, force: true })));

describe('FileConfigProvider', () => {
  test('creates the default config file', () => {
    const home = sandbox();
    const config = new FileConfigProvider(home).load();
    assert.equal(config.taskbookDirectory, home);
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(home, '.taskbook.json'), 'utf8')), DEFAULT_CONFIG);
  });

  test('fix D3: missing keys fall back to defaults', () => {
    const home = sandbox();
    fs.writeFileSync(path.join(home, '.taskbook.json'), '{"displayCompleteTasks": false}');
    const config = new FileConfigProvider(home).load();
    assert.equal(config.taskbookDirectory, home);
    assert.equal(config.displayCompleteTasks, false);
    assert.equal(config.displayProgressOverview, true);
  });

  test('expands ~ in the taskbook directory', () => {
    const home = sandbox();
    fs.writeFileSync(path.join(home, '.taskbook.json'), '{"taskbookDirectory": "~/data"}');
    assert.equal(new FileConfigProvider(home).load().taskbookDirectory, path.join(home, 'data'));
  });
});

describe('resolveTaskbookDirectory', () => {
  const home = sandbox();
  fs.mkdirSync(path.join(home, 'flag'));
  fs.mkdirSync(path.join(home, 'env'));
  const base = { homeDirectory: home, flag: undefined, environment: undefined, config: home };

  test('uses the flag, then the environment, then the config', () => {
    assert.equal(resolveTaskbookDirectory({ ...base, flag: `${home}/flag`, environment: `${home}/env` }), path.join(home, 'flag', '.taskbook'));
    assert.equal(resolveTaskbookDirectory({ ...base, environment: `${home}/env` }), path.join(home, 'env', '.taskbook'));
    assert.equal(resolveTaskbookDirectory(base), path.join(home, '.taskbook'));
  });

  test('accepts a path that already ends with .taskbook', () => {
    assert.equal(resolveTaskbookDirectory({ ...base, flag: '~/flag/.taskbook' }), path.join(home, 'flag', '.taskbook'));
  });

  test('reports an empty flag and a missing directory', () => {
    assert.throws(() => resolveTaskbookDirectory({ ...base, flag: '' }), { code: 'missing-taskbook-dir-value' });
    assert.throws(() => resolveTaskbookDirectory({ ...base, flag: '~/nope' }), { code: 'invalid-taskbook-dir', detail: '~/nope' });
  });
});

describe('JsonFileItemRepository', () => {
  test('round-trips items and writes through a temp file', () => {
    const root = path.join(sandbox(), '.taskbook');
    const first = new TaskbookWorkspace(root);
    const done = task(2, { priority: 3 });
    done.check();
    first.items.add(note(1));
    first.items.add(done);
    first.items.save();

    const second = new TaskbookWorkspace(root);
    const restored = second.items.find(2);
    assert.ok(restored instanceof Task);
    assert.deepEqual([restored.isComplete, restored.priority], [true, 3]);
    assert.equal(second.items.nextId(), 3);
    assert.deepEqual(fs.readdirSync(path.join(root, '.temp')), []);
  });

  test('reads the storage file once per run', () => {
    const root = path.join(sandbox(), '.taskbook');
    new TaskbookWorkspace(root);
    const file = path.join(root, 'storage', 'storage.json');
    fs.writeFileSync(file, JSON.stringify({ 1: task(1).toJSON() }));

    const reads = { count: 0 };
    const original = fs.readFileSync;
    const counting = ((...args: Parameters<typeof fs.readFileSync>) => {
      if (args[0] === file) reads.count++;
      return original(...args);
    }) as typeof fs.readFileSync;
    fs.readFileSync = counting;
    try {
      const repository = new JsonFileItemRepository(file, path.join(root, '.temp'));
      repository.all();
      repository.find(1);
      repository.nextId();
    } finally {
      fs.readFileSync = original;
    }
    assert.equal(reads.count, 1);
  });
});

test('help lists every command option', () => {
  const options = [...createCommandRegistry().all().map((command) => command.option), ...GLOBAL_OPTIONS];
  const help = buildHelp(options);
  for (const option of options.filter((option) => option.flag !== 'none')) {
    assert.match(help, new RegExp(`--${option.flag}\\b`));
  }
  assert.match(help, /^ {8}none {13}Display board view$/m);
});
