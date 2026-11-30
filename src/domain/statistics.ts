// Підсумкова статистика по елементах.
import { isTask, type Item } from './item.ts';

export interface Statistics {
  readonly percent: number;
  readonly complete: number;
  readonly inProgress: number;
  readonly pending: number;
  readonly notes: number;
}

export interface GroupSummary {
  readonly tasks: number;
  readonly complete: number;
  readonly notes: number;
}

export function statisticsOf(items: readonly Item[]): Statistics {
  let [complete, inProgress, pending, notes] = [0, 0, 0, 0];
  for (const item of items) {
    if (!isTask(item)) {
      notes++;
    } else if (item.isComplete) {
      complete++;
    } else if (item.inProgress) {
      inProgress++;
    } else {
      pending++;
    }
  }

  const total = complete + inProgress + pending;
  const percent = total === 0 ? 0 : Math.floor((complete * 100) / total);
  return { percent, complete, inProgress, pending, notes };
}

export function summaryOf(items: readonly Item[]): GroupSummary {
  const tasks = items.filter(isTask);
  return {
    tasks: tasks.length,
    complete: tasks.filter((task) => task.isComplete).length,
    notes: items.length - tasks.length,
  };
}

export function isGroupComplete(items: readonly Item[]): boolean {
  const { tasks, complete, notes } = summaryOf(items);
  return tasks === complete && notes === 0;
}
