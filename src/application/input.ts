// Розбір позиційних аргументів команд і перевірка ідентифікаторів.
import { TaskbookError } from '../domain/errors.ts';
import { MY_BOARD } from '../domain/item.ts';
import type { ItemRepository } from '../domain/item-repository.ts';
import { DEFAULT_PRIORITY, parsePriorityToken, type Priority } from '../domain/priority.ts';

export interface NewItemInput {
  readonly boards: readonly string[];
  readonly description: string;
  readonly priority: Priority;
}

// «@board» — дошка, «p:N» — пріоритет, решта — опис.
export function parseNewItem(input: readonly string[]): NewItemInput {
  const priorities = input.map(parsePriorityToken).filter((priority) => priority !== undefined);
  const textTokens = input.filter((token) => parsePriorityToken(token) === undefined);
  const boards = textTokens.filter(isBoardToken);
  const description = textTokens.filter((token) => !isBoardToken(token)).join(' ');

  // Виправлення Д1: оригінал створював задачу з порожнім описом.
  if (description.length === 0) {
    throw new TaskbookError('missing-description');
  }

  return {
    boards: boards.length === 0 ? [MY_BOARD] : boards,
    description,
    priority: priorities[0] ?? DEFAULT_PRIORITY,
  };
}

// «@» без назви — частина опису, а не дошка.
function isBoardToken(token: string): boolean {
  return token.startsWith('@') && token.length > 1;
}

// Перевіряє список ідентифікаторів і повертає їх без повторів.
export function validateIds(rawIds: readonly string[], repository: ItemRepository): number[] {
  if (rawIds.length === 0) {
    throw new TaskbookError('missing-id');
  }

  const ids: number[] = [];
  for (const raw of new Set(rawIds)) {
    const id = Number(raw);
    if (!Number.isInteger(id) || !repository.has(id)) {
      throw new TaskbookError('invalid-id', raw);
    }
    if (!ids.includes(id)) {
      ids.push(id);
    }
  }
  return ids;
}

export interface TargetedInput {
  readonly id: number;
  readonly rest: readonly string[];
}

// Команди виду «tb --edit @3 ...»: рівно один аргумент «@id».
export function parseTarget(input: readonly string[], repository: ItemRepository): TargetedInput {
  const targets = input.filter((token) => token.startsWith('@'));
  const [target] = targets;

  if (target === undefined) {
    throw new TaskbookError('missing-id');
  }
  if (targets.length > 1) {
    throw new TaskbookError('invalid-ids-number');
  }

  const rawId = target.replace('@', '');
  if (rawId.length === 0) {
    throw new TaskbookError('missing-id');
  }

  const [id] = validateIds([rawId], repository) as [number];
  return { id, rest: input.filter((token) => token !== target) };
}

export function boardName(token: string): string {
  return token === 'myboard' ? MY_BOARD : `@${token}`;
}
