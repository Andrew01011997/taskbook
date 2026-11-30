// Корінь композиції: тут створюються всі залежності (Dependency Injection замість синглтонів),
// а помилки предметної області перетворюються на повідомлення й код завершення 1.
import fs from 'node:fs';
import os from 'node:os';
import updateNotifier from 'update-notifier';
import { createCommandRegistry } from '../application/commands.ts';
import { Taskbook } from '../application/taskbook.ts';
import { systemClock } from '../domain/clock.ts';
import { TaskbookError } from '../domain/errors.ts';
import { systemClipboard } from '../infrastructure/clipboard.ts';
import { ConsoleOutput } from '../infrastructure/console/console-output.ts';
import { FileConfigProvider } from '../infrastructure/file-config.ts';
import { resolveTaskbookDirectory } from '../infrastructure/taskbook-directory.ts';
import { TaskbookWorkspace } from '../infrastructure/workspace.ts';
import { parseArguments } from './arguments.ts';

const pkg = JSON.parse(fs.readFileSync(new URL('../../package.json', import.meta.url), 'utf8')) as {
  name: string;
  version: string;
};

export function main(): void {
  const homeDirectory = os.homedir();
  const configProvider = new FileConfigProvider(homeDirectory);
  configProvider.ensureExists();

  const registry = createCommandRegistry();
  const { input, flags } = parseArguments(registry.all(), pkg);
  updateNotifier({ pkg }).notify();

  const config = configProvider.load();
  const output = new ConsoleOutput({
    clock: systemClock,
    displayCompleteTasks: config.displayCompleteTasks,
    displayProgressOverview: config.displayProgressOverview,
  });

  try {
    const root = resolveTaskbookDirectory({
      homeDirectory,
      flag: Object.hasOwn(flags, 'taskbookDir') ? flags.taskbookDir : undefined,
      environment: process.env.TASKBOOK_DIR,
      config: config.taskbookDirectory,
    });
    const workspace = new TaskbookWorkspace(root);
    const taskbook = new Taskbook(registry, {
      items: workspace.items,
      archive: workspace.archive,
      output,
      clipboard: systemClipboard,
      clock: systemClock,
    });
    taskbook.run(flags, input);
  } catch (error) {
    if (error instanceof TaskbookError) {
      output.error(error);
      process.exitCode = 1;
      return;
    }
    throw error;
  }
}
