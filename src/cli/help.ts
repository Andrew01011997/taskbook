// Довідка генерується з описів команд, тож нова команда автоматично потрапляє в help.
import type { OptionDescriptor } from '../application/command.ts';

// Опції, які обробляє сам CLI, а не команди.
export const GLOBAL_OPTIONS: readonly OptionDescriptor[] = [
  { flag: 'help', alias: 'h', description: 'Display help message', examples: [] },
  { flag: 'taskbook-dir', description: 'Define a custom taskbook directory', examples: [] },
  { flag: 'version', alias: 'v', description: 'Display installed version', examples: [] },
];

const COLUMN_WIDTH = 19;

// Порядок опцій у довідці (як в оригінальному help.js).
const HELP_ORDER = [
  'none', 'archive', 'begin', 'check', 'clear', 'copy', 'delete', 'edit', 'find', 'help', 'list',
  'move', 'note', 'priority', 'restore', 'star', 'taskbook-dir', 'task', 'timeline', 'version',
];

export function buildHelp(options: readonly OptionDescriptor[]): string {
  const ordered = [...options].sort((a, b) => rank(a) - rank(b));
  const optionLines = ordered.map((option) => `      ${label(option).padEnd(COLUMN_WIDTH)}${option.description}`);
  const exampleLines = ordered.flatMap((option) => option.examples.map((example) => `      $ tb${example ? ` ${example}` : ''}`));

  return ['', '  Usage', '    $ tb [<options> ...]', '', '    Options', ...optionLines, '', '    Examples', ...exampleLines, ''].join('\n');
}

function label(option: OptionDescriptor): string {
  if (option.flag === 'none') {
    return '  none';
  }
  return option.alias === undefined ? `--${option.flag}` : `--${option.flag}, -${option.alias}`;
}

function rank(option: OptionDescriptor): number {
  const index = HELP_ORDER.indexOf(option.flag);
  return index === -1 ? HELP_ORDER.length : index;
}
