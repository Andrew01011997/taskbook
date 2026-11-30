// Помилки предметної області замість process.exit() у бізнес-логіці.

export type TaskbookErrorCode =
  | 'missing-id'
  | 'invalid-id'
  | 'invalid-ids-number'
  | 'missing-description'
  | 'missing-boards'
  | 'invalid-priority'
  | 'missing-taskbook-dir-value'
  | 'invalid-taskbook-dir';

export class TaskbookError extends Error {
  readonly code: TaskbookErrorCode;
  readonly detail: string | undefined;

  constructor(code: TaskbookErrorCode, detail?: string) {
    super(detail === undefined ? code : `${code}: ${detail}`);
    this.name = 'TaskbookError';
    this.code = code;
    this.detail = detail;
  }
}
