// Патерн Facade: єдина точка входу прикладного шару для CLI.
import type { CommandContext } from './command.ts';
import type { CommandRegistry } from './command-registry.ts';

export class Taskbook {
  private readonly registry: CommandRegistry;
  private readonly context: CommandContext;

  constructor(registry: CommandRegistry, context: CommandContext) {
    this.registry = registry;
    this.context = context;
  }

  run(flags: Readonly<Record<string, unknown>>, input: readonly string[]): void {
    this.registry.resolve(flags).execute(input, this.context);
  }
}
