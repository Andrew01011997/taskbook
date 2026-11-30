// Команди-перемикачі (check, begin, star).
// Template Method: спільний алгоритм у ToggleCommand, підкласи задають лише сам перемикач.
import { isTask, type Item } from '../../domain/item.ts';
import type { Command, CommandContext, OptionDescriptor } from '../command.ts';
import { validateIds } from '../input.ts';
import type { ToggleKind } from '../output.ts';

abstract class ToggleCommand implements Command {
  abstract readonly key: string;
  abstract readonly option: OptionDescriptor;
  protected abstract readonly kind: ToggleKind;

  execute(input: readonly string[], { items, output }: CommandContext): void {
    const ids = validateIds(input, items);
    const [switchedOn, switchedOff]: [number[], number[]] = [[], []];

    for (const id of ids) {
      const item = items.find(id);
      if (item === undefined) {
        continue;
      }
      const result = this.toggle(item);
      if (result !== undefined) {
        (result ? switchedOn : switchedOff).push(id);
      }
    }

    items.save();
    output.toggled(this.kind, switchedOn, switchedOff);
  }

  // Повертає новий стан або undefined, якщо до елемента дія не застосовна.
  protected abstract toggle(item: Item): boolean | undefined;
}

export class CheckCommand extends ToggleCommand {
  readonly key = 'check';
  readonly option: OptionDescriptor = { flag: 'check', alias: 'c', description: 'Check/uncheck task', examples: ['--check 1 2'] };
  protected readonly kind = 'check';

  protected toggle(item: Item): boolean | undefined {
    return isTask(item) ? item.check() : undefined;
  }
}

export class BeginCommand extends ToggleCommand {
  readonly key = 'begin';
  readonly option: OptionDescriptor = { flag: 'begin', alias: 'b', description: 'Start/pause task', examples: ['--begin 2 3'] };
  protected readonly kind = 'begin';

  protected toggle(item: Item): boolean | undefined {
    return isTask(item) ? item.begin() : undefined;
  }
}

export class StarCommand extends ToggleCommand {
  readonly key = 'star';
  readonly option: OptionDescriptor = { flag: 'star', alias: 's', description: 'Star/unstar item', examples: ['--star 2'] };
  protected readonly kind = 'star';

  protected toggle(item: Item): boolean {
    return item.toggleStar();
  }
}
