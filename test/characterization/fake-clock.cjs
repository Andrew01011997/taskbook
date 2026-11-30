'use strict';
// Фіксує системний час для детермінованого виводу: TASKBOOK_FAKE_NOW=<ISO-дата>.
const fixed = process.env.TASKBOOK_FAKE_NOW;

if (fixed) {
  const RealDate = Date;
  const now = new RealDate(fixed).getTime();

  class FakeDate extends RealDate {
    constructor(...args) {
      if (args.length === 0) {
        super(now);
      } else {
        super(...args);
      }
    }

    static now() {
      return now;
    }
  }

  globalThis.Date = FakeDate;
}
