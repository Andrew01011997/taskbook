// Відновлення справжніх екземплярів Task/Note із JSON-сховища
// (раніше після читання файлу програма працювала з «голими» об'єктами й прапорцем _isTask).
import { Note, Task, type Item, type ItemProps } from './item.ts';
import { parsePriority } from './priority.ts';
import { TaskState } from './task-state.ts';

type Raw = Readonly<Record<string, unknown>>;

export function itemFromStored(raw: Raw, id: number): Item {
  const props: ItemProps = {
    id,
    description: typeof raw.description === 'string' ? raw.description : String(raw.description ?? ''),
    boards: Array.isArray(raw.boards) ? raw.boards.map(String) : [],
    date: String(raw._date ?? ''),
    timestamp: Number(raw._timestamp ?? 0),
    isStarred: raw.isStarred === true,
  };

  if (raw._isTask !== true) {
    return new Note(props);
  }

  const priority = parsePriority(raw.priority);
  return new Task({
    ...props,
    state: TaskState.from(raw.isComplete === true, raw.inProgress === true),
    ...(priority === undefined ? {} : { priority }),
  });
}
