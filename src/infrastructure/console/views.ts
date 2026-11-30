// Template Method: спільний алгоритм виводу груп елементів (дошки, хронологія, архів),
// підкласи визначають лише суфікс рядка елемента.
// Раніше — дві майже однакові пари методів displayByBoard/displayByDate і _displayItemBy*.
import signale from 'signale';
import { chalk } from './colors.ts';
import type { Clock } from '../../domain/clock.ts';
import type { ItemGroups } from '../../domain/grouping.ts';
import { MY_BOARD, isTask, type Item } from '../../domain/item.ts';
import { isGroupComplete, summaryOf } from '../../domain/statistics.ts';

const { grey, red, underline, yellow } = chalk;
const DAY_MS = 24 * 60 * 60 * 1000;

export abstract class GroupedItemsView {
  protected readonly clock: Clock;
  private readonly displayCompleteTasks: boolean;

  constructor(clock: Clock, displayCompleteTasks: boolean) {
    this.clock = clock;
    this.displayCompleteTasks = displayCompleteTasks;
  }

  render(groups: ItemGroups): void {
    for (const [title, items] of groups) {
      if (this.isVisibleGroup(items)) {
        this.renderTitle(title, items);
        items.filter((item) => this.isVisibleItem(item)).forEach((item) => this.renderItem(item));
      }
    }
  }

  // Налаштування displayCompleteTasks приховує виконані задачі та повністю виконані групи.
  private isVisibleGroup(items: readonly Item[]): boolean {
    return this.displayCompleteTasks || !isGroupComplete(items);
  }

  private isVisibleItem(item: Item): boolean {
    return this.displayCompleteTasks || !isTask(item) || !item.isComplete;
  }

  protected abstract suffix(item: Item): string;

  private renderTitle(title: string, items: readonly Item[]): void {
    const today = this.clock.now().toDateString();
    const message = title === today ? `${underline(title)} ${grey('[Today]')}` : underline(title);
    const { tasks, complete } = summaryOf(items);
    signale.log({ prefix: '\n ', message, suffix: grey(`[${complete}/${tasks}]`) });
  }

  private renderItem(item: Item): void {
    const line = { prefix: this.prefix(item), message: this.message(item), suffix: this.suffix(item) };
    if (!isTask(item)) {
      signale.note(line);
    } else if (item.isComplete) {
      signale.success(line);
    } else if (item.inProgress) {
      signale.await(line);
    } else {
      signale.pending(line);
    }
  }

  private prefix(item: Item): string {
    const id = String(item.id);
    return [' '.repeat(Math.max(0, 4 - id.length)), grey(`${id}.`)].join(' ');
  }

  private message(item: Item): string {
    if (!isTask(item)) {
      return item.description;
    }
    if (item.isComplete) {
      return grey(item.description);
    }
    switch (item.priority) {
      case 3:
        return `${underline.red(item.description)} ${red('(!!)')}`;
      case 2:
        return `${underline.yellow(item.description)} ${yellow('(!)')}`;
      default:
        return item.description;
    }
  }

  protected star(item: Item): string {
    return item.isStarred ? yellow('★') : '';
  }
}

// tb, tb --find, tb --list: вік елемента та зірочка.
export class BoardView extends GroupedItemsView {
  protected suffix(item: Item): string {
    const age = Math.round(Math.abs((item.timestamp - this.clock.now().getTime()) / DAY_MS));
    return age === 0 ? this.star(item) : `${grey(`${age}d`)} ${this.star(item)}`;
  }
}

// tb --timeline, tb --archive: дошки елемента та зірочка.
export class TimelineView extends GroupedItemsView {
  protected suffix(item: Item): string {
    const boards = item.boards.filter((board) => board !== MY_BOARD).map((board) => grey(board));
    return `${boards.join(' ')} ${this.star(item)}`;
  }
}
