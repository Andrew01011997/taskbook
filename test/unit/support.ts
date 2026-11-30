// Допоміжні підробки для модульних тестів (залежності передаються явно — DI).
import type { CommandContext } from '../../src/application/command.ts';
import type { Clipboard, TaskbookOutput, ToggleKind } from '../../src/application/output.ts';
import type { Clock } from '../../src/domain/clock.ts';
import type { TaskbookError } from '../../src/domain/errors.ts';
import type { ItemGroups } from '../../src/domain/grouping.ts';
import { Note, Task, type Item, type TaskProps } from '../../src/domain/item.ts';
import { InMemoryItemRepository } from '../../src/domain/item-repository.ts';
import type { Priority } from '../../src/domain/priority.ts';
import type { Statistics } from '../../src/domain/statistics.ts';

export const NOW = new Date(Date.UTC(2026, 0, 15, 10));
export const fixedClock: Clock = { now: () => NOW };

export function task(id: number, overrides: Partial<TaskProps> = {}): Task {
  return new Task({ id, description: `task ${id}`, boards: ['My Board'], date: NOW.toDateString(), timestamp: NOW.getTime(), ...overrides });
}

export function note(id: number, overrides: Partial<TaskProps> = {}): Note {
  return new Note({ id, description: `note ${id}`, boards: ['My Board'], date: NOW.toDateString(), timestamp: NOW.getTime(), ...overrides });
}

export type OutputCall = readonly [string, ...unknown[]];

export class RecordingOutput implements TaskbookOutput {
  readonly calls: OutputCall[] = [];

  showBoards(groups: ItemGroups): void {
    this.calls.push(['showBoards', toIds(groups)]);
  }
  showTimeline(groups: ItemGroups): void {
    this.calls.push(['showTimeline', toIds(groups)]);
  }
  showStatistics(statistics: Statistics): void {
    this.calls.push(['showStatistics', statistics]);
  }
  created(item: Item): void {
    this.calls.push(['created', item.id]);
  }
  toggled(kind: ToggleKind, on: readonly number[], off: readonly number[]): void {
    this.calls.push(['toggled', kind, [...on], [...off]]);
  }
  edited(id: number): void {
    this.calls.push(['edited', id]);
  }
  moved(id: number, boards: readonly string[]): void {
    this.calls.push(['moved', id, [...boards]]);
  }
  prioritized(id: number, priority: Priority): void {
    this.calls.push(['prioritized', id, priority]);
  }
  deleted(ids: readonly number[]): void {
    this.calls.push(['deleted', [...ids]]);
  }
  restored(ids: readonly number[]): void {
    this.calls.push(['restored', [...ids]]);
  }
  copied(ids: readonly number[]): void {
    this.calls.push(['copied', [...ids]]);
  }
  error(error: TaskbookError): void {
    this.calls.push(['error', error.code, error.detail]);
  }
}

function toIds(groups: ItemGroups): Record<string, number[]> {
  return Object.fromEntries([...groups].map(([key, items]) => [key, items.map((item) => item.id)]));
}

export class CountingRepository extends InMemoryItemRepository {
  saves = 0;

  override save(): void {
    this.saves++;
  }
}

export interface TestContext extends CommandContext {
  readonly items: CountingRepository;
  readonly archive: CountingRepository;
  readonly output: RecordingOutput;
  readonly copiedText: string[];
}

export function createContext(items: readonly Item[] = [], archived: readonly Item[] = []): TestContext {
  const copiedText: string[] = [];
  const clipboard: Clipboard = { write: (text) => copiedText.push(text) };
  return {
    items: new CountingRepository(items),
    archive: new CountingRepository(archived),
    output: new RecordingOutput(),
    clipboard,
    clock: fixedClock,
    copiedText,
  };
}
