// Патерн Command: кожна дія CLI — окремий об'єкт з єдиним методом execute().
import type { Clock } from '../domain/clock.ts';
import type { ItemRepository } from '../domain/item-repository.ts';
import type { Clipboard, TaskbookOutput } from './output.ts';

export interface CommandContext {
  readonly items: ItemRepository;
  readonly archive: ItemRepository;
  readonly output: TaskbookOutput;
  readonly clipboard: Clipboard;
  readonly clock: Clock;
}

// Опис опції для довідки та розбору аргументів.
export interface OptionDescriptor {
  readonly flag: string;
  readonly alias?: string;
  readonly description: string;
  readonly examples: readonly string[];
}

export interface Command {
  // Ключ прапорця в розібраних аргументах (camelCase); null — команда за замовчуванням.
  readonly key: string | null;
  readonly option: OptionDescriptor;
  execute(input: readonly string[], context: CommandContext): void;
}
