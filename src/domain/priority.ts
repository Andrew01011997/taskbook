// Пріоритет задачі як окремий тип-значення (раніше — то число, то рядок).

export type Priority = 1 | 2 | 3;

export const DEFAULT_PRIORITY: Priority = 1;

export function parsePriority(value: unknown): Priority | undefined {
  const number = typeof value === 'number' ? value : Number.parseInt(String(value), 10);
  return number === 1 || number === 2 || number === 3 ? number : undefined;
}

// Токен на кшталт «p:2» у тексті нової задачі.
export function parsePriorityToken(token: string): Priority | undefined {
  const match = /^p:([123])$/.exec(token);
  return match ? parsePriority(match[1]) : undefined;
}
