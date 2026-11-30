// Реєстр команд: замінює ланцюг із 16 умов if (flags.x) в index.js.
import type { Command } from './command.ts';

export class CommandRegistry {
  private readonly commands: readonly Command[];
  private readonly fallback: Command;

  // Порядок команд визначає пріоритет, якщо передано кілька прапорців одночасно.
  constructor(commands: readonly Command[], fallback: Command) {
    this.commands = commands;
    this.fallback = fallback;
  }

  resolve(flags: Readonly<Record<string, unknown>>): Command {
    return this.commands.find((command) => command.key !== null && flags[command.key] === true) ?? this.fallback;
  }

  all(): readonly Command[] {
    return [this.fallback, ...this.commands];
  }
}
