// Порт виводу результатів. Реалізація для консолі — infrastructure/console.
import type { TaskbookError } from '../domain/errors.ts';
import type { ItemGroups } from '../domain/grouping.ts';
import type { Item } from '../domain/item.ts';
import type { Priority } from '../domain/priority.ts';
import type { Statistics } from '../domain/statistics.ts';

export type ToggleKind = 'check' | 'begin' | 'star';

export interface TaskbookOutput {
  showBoards(groups: ItemGroups): void;
  showTimeline(groups: ItemGroups): void;
  showStatistics(statistics: Statistics): void;
  created(item: Item): void;
  toggled(kind: ToggleKind, switchedOn: readonly number[], switchedOff: readonly number[]): void;
  edited(id: number): void;
  moved(id: number, boards: readonly string[]): void;
  prioritized(id: number, priority: Priority): void;
  deleted(ids: readonly number[]): void;
  restored(ids: readonly number[]): void;
  copied(ids: readonly number[]): void;
  error(error: TaskbookError): void;
}

export interface Clipboard {
  write(text: string): void;
}
