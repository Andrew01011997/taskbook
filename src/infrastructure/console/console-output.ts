// Adapter: реалізація порту TaskbookOutput поверх бібліотек signale і chalk.
// Повідомлення задані таблицями замість ~25 окремих методів-дублікатів.
import signale from 'signale';
import { chalk } from './colors.ts';
import type { TaskbookOutput, ToggleKind } from '../../application/output.ts';
import type { Clock } from '../../domain/clock.ts';
import type { TaskbookError, TaskbookErrorCode } from '../../domain/errors.ts';
import type { ItemGroups } from '../../domain/grouping.ts';
import type { Item } from '../../domain/item.ts';
import type { Priority } from '../../domain/priority.ts';
import type { Statistics } from '../../domain/statistics.ts';
import { BoardView, TimelineView } from './views.ts';

const { blue, green, grey, magenta, red, yellow } = chalk;

signale.config({ displayLabel: false });

const TOGGLE_MESSAGES: Readonly<Record<ToggleKind, { on: string; off: string; noun: readonly [string, string] }>> = {
  check: { on: 'Checked', off: 'Unchecked', noun: ['task', 'tasks'] },
  begin: { on: 'Started', off: 'Paused', noun: ['task', 'tasks'] },
  star: { on: 'Starred', off: 'Unstarred', noun: ['item', 'items'] },
};

const ERROR_MESSAGES: Readonly<Record<TaskbookErrorCode, { prefix: string; message: string; detail?: (text: string) => string }>> = {
  'missing-id': { prefix: '\n', message: 'No id was given as input' },
  'invalid-id': { prefix: '\n', message: 'Unable to find item with id:', detail: grey },
  'invalid-ids-number': { prefix: '\n', message: 'More than one ids were given as input' },
  'missing-description': { prefix: '\n', message: 'No description was given as input' },
  'missing-boards': { prefix: '\n', message: 'No boards were given as input' },
  'invalid-priority': { prefix: '\n', message: 'Priority can only be 1, 2 or 3' },
  'missing-taskbook-dir-value': { prefix: '\n ', message: 'Please provide a value for --taskbook-dir or remove the flag.' },
  'invalid-taskbook-dir': { prefix: '\n', message: 'Custom app directory was not found on your system:', detail: red },
};

const PRIORITY_LABELS: Readonly<Record<Priority, string>> = {
  1: green('normal'),
  2: yellow('medium'),
  3: red('high'),
};

function colorPercent(percent: number): string {
  if (percent >= 75) {
    return green(`${percent}%`);
  }
  return percent >= 50 ? yellow(`${percent}%`) : `${percent}%`;
}

export interface ConsoleOutputOptions {
  readonly clock: Clock;
  readonly displayCompleteTasks: boolean;
  readonly displayProgressOverview: boolean;
}

export class ConsoleOutput implements TaskbookOutput {
  private readonly boardView: BoardView;
  private readonly timelineView: TimelineView;
  private readonly displayProgressOverview: boolean;

  constructor(options: ConsoleOutputOptions) {
    this.boardView = new BoardView(options.clock, options.displayCompleteTasks);
    this.timelineView = new TimelineView(options.clock, options.displayCompleteTasks);
    this.displayProgressOverview = options.displayProgressOverview;
  }

  showBoards(groups: ItemGroups): void {
    this.boardView.render(groups);
  }

  showTimeline(groups: ItemGroups): void {
    this.timelineView.render(groups);
  }

  showStatistics({ percent, complete, inProgress, pending, notes }: Statistics): void {
    if (!this.displayProgressOverview) {
      return;
    }

    const status = [
      `${green(String(complete))} ${grey('done')}`,
      `${blue(String(inProgress))} ${grey('in-progress')}`,
      `${magenta(String(pending))} ${grey('pending')}`,
      `${blue(String(notes))} ${grey(notes === 1 ? 'note' : 'notes')}`,
    ];

    if (complete + inProgress + pending + notes === 0) {
      signale.log({ prefix: '\n ', message: 'Type `tb --help` to get started' });
    }
    signale.log({ prefix: '\n ', message: grey(`${colorPercent(percent)} of all tasks complete.`) });
    signale.log({ prefix: ' ', message: status.join(grey(' · ')), suffix: '\n' });
  }

  created(item: Item): void {
    this.success(`Created ${item.isTask ? 'task:' : 'note:'}`, grey(String(item.id)));
  }

  toggled(kind: ToggleKind, switchedOn: readonly number[], switchedOff: readonly number[]): void {
    const { on, off, noun } = TOGGLE_MESSAGES[kind];
    this.successForIds(on, noun, switchedOn);
    this.successForIds(off, noun, switchedOff);
  }

  edited(id: number): void {
    this.success('Updated description of item:', grey(String(id)));
  }

  moved(id: number, boards: readonly string[]): void {
    this.success(`Move item: ${grey(String(id))} to`, grey(boards.join(', ')));
  }

  prioritized(id: number, priority: Priority): void {
    this.success(`Updated priority of task: ${grey(String(id))} to`, PRIORITY_LABELS[priority]);
  }

  deleted(ids: readonly number[]): void {
    this.successForIds('Deleted', ['item', 'items'], ids);
  }

  restored(ids: readonly number[]): void {
    this.successForIds('Restored', ['item', 'items'], ids);
  }

  copied(ids: readonly number[]): void {
    this.successForIds('Copied the', ['description of item', 'descriptions of items'], ids);
  }

  error(error: TaskbookError): void {
    const { prefix, message, detail } = ERROR_MESSAGES[error.code];
    const suffix = detail && error.detail !== undefined ? detail(error.detail) : undefined;
    signale.error(suffix === undefined ? { prefix, message } : { prefix, message, suffix });
  }

  private successForIds(verb: string, [singular, plural]: readonly [string, string], ids: readonly number[]): void {
    if (ids.length > 0) {
      this.success(`${verb} ${ids.length > 1 ? plural : singular}:`, grey(ids.join(', ')));
    }
  }

  private success(message: string, suffix: string): void {
    signale.success({ prefix: '\n', message, suffix });
  }
}
