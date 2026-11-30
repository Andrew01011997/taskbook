// Визначення каталогу даних: прапорець --taskbook-dir → змінна TASKBOOK_DIR → конфігурація → домашній каталог.
import fs from 'node:fs';
import path from 'node:path';
import { TaskbookError } from '../domain/errors.ts';

export const TASKBOOK_DIRECTORY_NAME = '.taskbook';

export interface DirectorySources {
  readonly homeDirectory: string;
  // undefined — прапорець не передано; рядок (можливо порожній) — передано.
  readonly flag: unknown;
  readonly environment: string | undefined;
  readonly config: string;
}

export function resolveTaskbookDirectory(sources: DirectorySources): string {
  const candidate = selectCandidate(sources);
  if (candidate === undefined) {
    return path.join(sources.homeDirectory, TASKBOOK_DIRECTORY_NAME);
  }

  const resolved = path.resolve(expandHome(candidate, sources.homeDirectory));
  if (path.basename(resolved) === TASKBOOK_DIRECTORY_NAME) {
    assertExists(path.dirname(resolved), candidate);
    return resolved;
  }

  assertExists(resolved, candidate);
  return path.join(resolved, TASKBOOK_DIRECTORY_NAME);
}

function selectCandidate({ flag, environment, config }: DirectorySources): string | undefined {
  if (flag !== undefined && !isPresentString(flag)) {
    throw new TaskbookError('missing-taskbook-dir-value');
  }
  return [flag, environment, config].find(isPresentString);
}

function isPresentString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function expandHome(directory: string, homeDirectory: string): string {
  return directory.replace(/^~(?=$|[\\/])/, homeDirectory);
}

function assertExists(directory: string, displayPath: string): void {
  if (!fs.existsSync(directory)) {
    throw new TaskbookError('invalid-taskbook-dir', displayPath.trim().length === 0 ? '""' : displayPath);
  }
}
