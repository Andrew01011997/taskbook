// Групування елементів за дошками та датами (чисті функції без звернень до диска).
import { MY_BOARD, type Item } from './item.ts';

export type ItemGroups = ReadonlyMap<string, readonly Item[]>;

// «My Board» завжди перша, далі — дошки в порядку першої появи.
export function boardsOf(items: readonly Item[]): string[] {
  const boards = new Set<string>([MY_BOARD]);
  for (const item of items) {
    item.boards.forEach((board) => boards.add(board));
  }
  return [...boards];
}

export function datesOf(items: readonly Item[]): string[] {
  return [...new Set(items.map((item) => item.date))];
}

export function groupByBoard(items: readonly Item[], boards: readonly string[]): ItemGroups {
  return groupBy(items, boards, (item, board) => item.isOn(board));
}

export function groupByDate(items: readonly Item[], dates: readonly string[] = datesOf(items)): ItemGroups {
  return groupBy(items, dates, (item, date) => item.date === date);
}

// Порядок груп визначається першим елементом, що до них потрапив (поведінка оригіналу).
function groupBy(items: readonly Item[], keys: readonly string[], belongs: (item: Item, key: string) => boolean): ItemGroups {
  const groups = new Map<string, Item[]>();
  for (const item of items) {
    for (const key of keys) {
      if (belongs(item, key)) {
        const group = groups.get(key);
        if (group) {
          group.push(item);
        } else {
          groups.set(key, [item]);
        }
      }
    }
  }
  return groups;
}
