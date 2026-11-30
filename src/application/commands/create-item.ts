// Створення задач і нотаток.
// Template Method: спільний алгоритм у CreateItemCommand.execute();
// Factory Method: підкласи визначають, який саме елемент створити (createItem).
import type { Item, ItemProps } from '../../domain/item.ts';
import { Note, Task } from '../../domain/item.ts';
import type { Priority } from '../../domain/priority.ts';
import type { Command, CommandContext, OptionDescriptor } from '../command.ts';
import { parseNewItem } from '../input.ts';

abstract class CreateItemCommand implements Command {
  abstract readonly key: string;
  abstract readonly option: OptionDescriptor;

  execute(input: readonly string[], { items, output, clock }: CommandContext): void {
    const { boards, description, priority } = parseNewItem(input);
    const now = clock.now();
    const item = this.createItem(
      { id: items.nextId(), description, boards, date: now.toDateString(), timestamp: now.getTime() },
      priority,
    );

    items.add(item);
    items.save();
    output.created(item);
  }

  protected abstract createItem(props: ItemProps, priority: Priority): Item;
}

export class CreateTaskCommand extends CreateItemCommand {
  readonly key = 'task';
  readonly option: OptionDescriptor = {
    flag: 'task',
    alias: 't',
    description: 'Create task',
    examples: ['--task @coding @reviews Review PR #42', '--task @coding Improve documentation', '--task Make some buttercream'],
  };

  protected createItem(props: ItemProps, priority: Priority): Item {
    return new Task({ ...props, priority });
  }
}

export class CreateNoteCommand extends CreateItemCommand {
  readonly key = 'note';
  readonly option: OptionDescriptor = {
    flag: 'note',
    alias: 'n',
    description: 'Create note',
    examples: ['--note @coding Mergesort worse-case O(nlogn)'],
  };

  protected createItem(props: ItemProps): Item {
    return new Note(props);
  }
}
