// Патерн State: стан задачі та переходи між станами
// (раніше — два незалежні булеві поля, які змінювалися в різних методах Taskbook).

export abstract class TaskState {
  abstract readonly isComplete: boolean;
  abstract readonly inProgress: boolean;

  // Перемикання «виконано / не виконано» (tb --check).
  abstract check(): TaskState;

  // Перемикання «в роботі / на паузі» (tb --begin).
  abstract begin(): TaskState;

  static from(isComplete: boolean, inProgress: boolean): TaskState {
    if (isComplete) {
      return COMPLETE;
    }
    return inProgress ? IN_PROGRESS : PENDING;
  }
}

class PendingState extends TaskState {
  readonly isComplete = false;
  readonly inProgress = false;

  check(): TaskState {
    return COMPLETE;
  }

  begin(): TaskState {
    return IN_PROGRESS;
  }
}

class InProgressState extends TaskState {
  readonly isComplete = false;
  readonly inProgress = true;

  check(): TaskState {
    return COMPLETE;
  }

  begin(): TaskState {
    return PENDING;
  }
}

class CompleteState extends TaskState {
  readonly isComplete = true;
  readonly inProgress = false;

  check(): TaskState {
    return PENDING;
  }

  begin(): TaskState {
    return IN_PROGRESS;
  }
}

export const PENDING: TaskState = new PendingState();
export const IN_PROGRESS: TaskState = new InProgressState();
export const COMPLETE: TaskState = new CompleteState();
