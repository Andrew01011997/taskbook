// Adapter над meow 5: розбір аргументів командного рядка.
// meow 5 визначає батьківський модуль через module.parent, тому завантажується через createRequire.
import { createRequire } from 'node:module';
import type { Command } from '../application/command.ts';
import { GLOBAL_OPTIONS, buildHelp } from './help.ts';

export interface ParsedArguments {
  readonly input: string[];
  readonly flags: Readonly<Record<string, unknown>>;
}

type MeowFlag = { readonly type: 'boolean' | 'string'; readonly alias?: string };

const require = createRequire(import.meta.url);

export function parseArguments(commands: readonly Command[], pkg: object): ParsedArguments {
  const meow = require('meow') as typeof import('meow').default;
  const flags: Record<string, MeowFlag> = {};

  for (const option of [...commands.map((command) => command.option), ...GLOBAL_OPTIONS]) {
    if (option.flag === 'none') {
      continue;
    }
    const key = option.flag.replace(/-([a-z])/g, (_match, letter: string) => letter.toUpperCase());
    const type = option.flag === 'taskbook-dir' ? 'string' : 'boolean';
    flags[key] = option.alias === undefined ? { type } : { type, alias: option.alias };
  }

  const { input, flags: parsed } = meow(buildHelp([...commands.map((command) => command.option), ...GLOBAL_OPTIONS]), {
    flags,
    pkg,
  });
  return { input, flags: parsed };
}
