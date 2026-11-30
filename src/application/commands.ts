// Перелік усіх команд. Нова команда = новий клас + один рядок тут.
import { CommandRegistry } from './command-registry.ts';
import { CreateNoteCommand, CreateTaskCommand } from './commands/create-item.ts';
import { ClearCommand, CopyCommand, DeleteCommand, RestoreCommand } from './commands/manage-items.ts';
import { EditCommand, MoveCommand, PriorityCommand } from './commands/modify-item.ts';
import { BeginCommand, CheckCommand, StarCommand } from './commands/toggle-items.ts';
import { ArchiveViewCommand, BoardViewCommand, FindCommand, ListCommand, TimelineCommand } from './commands/view-items.ts';

// Порядок збігається з порядком перевірок в оригінальному index.js.
export function createCommandRegistry(): CommandRegistry {
  return new CommandRegistry(
    [
      new ArchiveViewCommand(),
      new CreateTaskCommand(),
      new RestoreCommand(),
      new CreateNoteCommand(),
      new DeleteCommand(),
      new CheckCommand(),
      new BeginCommand(),
      new StarCommand(),
      new PriorityCommand(),
      new CopyCommand(),
      new TimelineCommand(),
      new FindCommand(),
      new ListCommand(),
      new EditCommand(),
      new MoveCommand(),
      new ClearCommand(),
    ],
    new BoardViewCommand(),
  );
}
