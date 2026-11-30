// Adapter над бібліотекою clipboardy.
import clipboardy from 'clipboardy';
import type { Clipboard } from '../application/output.ts';

export const systemClipboard: Clipboard = {
  write: (text) => clipboardy.writeSync(text),
};
