// Джерело поточного часу; у тестах підміняється фіксованим.

export interface Clock {
  now(): Date;
}

export const systemClock: Clock = {
  now: () => new Date(),
};
