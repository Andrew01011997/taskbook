// Видалення в архів, відновлення, очищення виконаних і копіювання описів.
import type { ItemRepository } from '../../domain/item-repository.ts';
import { completeTasks } from '../../domain/specification.ts';
import type { Command, CommandContext, OptionDescriptor } from '../command.ts';
import { validateIds } from '../input.ts';

// Переносить елементи між сховищем і архівом, призначаючи нові ідентифікатори.
function transfer(ids: readonly number[], from: ItemRepository, to: ItemRepository): void {
  for (const id of ids) {
    const item = from.remove(id);
    if (item) {
      item.assignId(to.nextId());
      to.add(item);
    }
  }
  to.save();
  from.save();
}

export class DeleteCommand implements Command {
  readonly key = 'delete';
  readonly option: OptionDescriptor = { flag: 'delete', alias: 'd', description: 'Delete item', examples: ['--delete 4'] };

  execute(input: readonly string[], { items, archive, output }: CommandContext): void {
    const ids = validateIds(input, items);
    transfer(ids, items, archive);
    output.deleted(ids);
  }
}

export class RestoreCommand implements Command {
  readonly key = 'restore';
  readonly option: OptionDescriptor = {
    flag: 'restore',
    alias: 'r',
    description: 'Restore items from archive',
    examples: ['--restore 4'],
  };

  execute(input: readonly string[], { items, archive, output }: CommandContext): void {
    const ids = validateIds(input, archive);
    transfer(ids, archive, items);
    output.restored(ids);
  }
}

export class ClearCommand implements Command {
  readonly key = 'clear';
  readonly option: OptionDescriptor = { flag: 'clear', description: 'Delete all checked items', examples: ['--clear'] };

  execute(_input: readonly string[], { items, archive, output }: CommandContext): void {
    const ids = items
      .all()
      .filter((item) => completeTasks.isSatisfiedBy(item))
      .map((item) => item.id);
    if (ids.length === 0) {
      return;
    }

    transfer(ids, items, archive);
    output.deleted(ids);
  }
}

export class CopyCommand implements Command {
  readonly key = 'copy';
  readonly option: OptionDescriptor = {
    flag: 'copy',
    alias: 'y',
    description: 'Copy item description',
    examples: ['--copy 1 2 3'],
  };

  execute(input: readonly string[], { items, clipboard, output }: CommandContext): void {
    const ids = validateIds(input, items);
    clipboard.write(ids.map((id) => items.find(id)?.description ?? '').join('\n'));
    output.copied(ids);
  }
}
