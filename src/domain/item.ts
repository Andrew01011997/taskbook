// Модель предметної області: елемент дошки, задача та нотатка.
// Поведінка (позначки, пріоритет, зірочка) тепер живе в моделі, а не в Taskbook.
import { DEFAULT_PRIORITY, type Priority } from './priority.ts';
import { PENDING, TaskState } from './task-state.ts';

export const MY_BOARD = 'My Board';

export interface ItemProps {
  readonly id: number;
  readonly description: string;
  readonly boards: readonly string[];
  readonly date: string;
  readonly timestamp: number;
  readonly isStarred?: boolean;
}

export interface TaskProps extends ItemProps {
  readonly priority?: Priority;
  readonly state?: TaskState;
}

interface StoredItemBase {
  readonly _id: number;
  readonly _date: string;
  readonly _timestamp: number;
  readonly description: string;
  readonly isStarred: boolean;
  readonly boards: readonly string[];
}

export interface StoredTask extends StoredItemBase {
  readonly _isTask: true;
  readonly isComplete: boolean;
  readonly inProgress: boolean;
  readonly priority: Priority;
}

export interface StoredNote extends StoredItemBase {
  readonly _isTask: false;
}

export type StoredItem = StoredTask | StoredNote;

export abstract class Item {
  private _id: number;
  private _description: string;
  private _boards: readonly string[];
  private _isStarred: boolean;
  readonly date: string;
  readonly timestamp: number;

  protected constructor(props: ItemProps) {
    this._id = props.id;
    this._description = props.description;
    this._boards = [...props.boards];
    this._isStarred = props.isStarred ?? false;
    this.date = props.date;
    this.timestamp = props.timestamp;
  }

  abstract readonly isTask: boolean;

  get id(): number {
    return this._id;
  }

  get description(): string {
    return this._description;
  }

  get boards(): readonly string[] {
    return this._boards;
  }

  get isStarred(): boolean {
    return this._isStarred;
  }

  assignId(id: number): void {
    this._id = id;
  }

  rename(description: string): void {
    this._description = description;
  }

  moveTo(boards: readonly string[]): void {
    this._boards = [...boards];
  }

  // Повертає новий стан позначки.
  toggleStar(): boolean {
    this._isStarred = !this._isStarred;
    return this._isStarred;
  }

  isOn(board: string): boolean {
    return this._boards.includes(board);
  }

  protected baseJSON(): StoredItemBase {
    return {
      _id: this._id,
      _date: this.date,
      _timestamp: this.timestamp,
      description: this._description,
      isStarred: this._isStarred,
      boards: [...this._boards],
    };
  }

  abstract toJSON(): StoredItem;
}

export class Task extends Item {
  readonly isTask = true;
  private _state: TaskState;
  private _priority: Priority;

  constructor(props: TaskProps) {
    super(props);
    this._state = props.state ?? PENDING;
    this._priority = props.priority ?? DEFAULT_PRIORITY;
  }

  get isComplete(): boolean {
    return this._state.isComplete;
  }

  get inProgress(): boolean {
    return this._state.inProgress;
  }

  get priority(): Priority {
    return this._priority;
  }

  // Повертає true, якщо задача стала виконаною.
  check(): boolean {
    this._state = this._state.check();
    return this._state.isComplete;
  }

  // Повертає true, якщо задача перейшла в роботу.
  begin(): boolean {
    this._state = this._state.begin();
    return this._state.inProgress;
  }

  prioritize(priority: Priority): void {
    this._priority = priority;
  }

  toJSON(): StoredTask {
    return {
      ...this.baseJSON(),
      _isTask: true,
      isComplete: this.isComplete,
      inProgress: this.inProgress,
      priority: this._priority,
    };
  }
}

export class Note extends Item {
  readonly isTask = false;

  constructor(props: ItemProps) {
    super(props);
  }

  toJSON(): StoredNote {
    return { ...this.baseJSON(), _isTask: false };
  }
}

export function isTask(item: Item): item is Task {
  return item instanceof Task;
}
