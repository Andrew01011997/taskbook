// chalk 2 — CommonJS-пакет, типи якого описують ES-експорт за замовчуванням,
// тому модуль підключається через require з явним типом.
import { createRequire } from 'node:module';
import type { Chalk } from 'chalk';

const require = createRequire(import.meta.url);

export const chalk = require('chalk') as Chalk;
