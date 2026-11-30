// Мінімальні оголошення типів для залежностей без власних типів.

declare module 'signale' {
  export interface LogObject {
    readonly prefix?: string;
    readonly message: string;
    readonly suffix?: string;
  }

  type Logger = (message: LogObject) => void;

  interface Signale {
    config(options: { readonly displayLabel?: boolean }): void;
    readonly await: Logger;
    readonly error: Logger;
    readonly log: Logger;
    readonly note: Logger;
    readonly pending: Logger;
    readonly success: Logger;
  }

  const signale: Signale;
  export default signale;
}

declare module 'clipboardy' {
  const clipboardy: { writeSync(text: string): void };
  export default clipboardy;
}

declare module 'update-notifier' {
  const updateNotifier: (options: { readonly pkg: { readonly name: string; readonly version: string } }) => {
    notify(): void;
  };
  export default updateNotifier;
}

declare module 'meow' {
  interface FlagOptions {
    readonly type: 'boolean' | 'string';
    readonly alias?: string;
  }

  interface MeowResult {
    readonly input: string[];
    readonly flags: Record<string, unknown>;
  }

  const meow: (help: string, options: { readonly flags: Readonly<Record<string, FlagOptions>>; readonly pkg?: object }) => MeowResult;
  export default meow;
}
