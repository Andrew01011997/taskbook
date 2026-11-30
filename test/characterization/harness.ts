// Виконує сценарій golden-master тесту для будь-якої реалізації CLI
// і повертає нормалізований знімок: вивід, код завершення та вміст JSON-файлів.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { scenario, type Step } from './scenario.ts';

export interface StepSnapshot {
  readonly step: number;
  readonly args: readonly string[];
  readonly status: number | null;
  readonly stdout: string;
  readonly stderr: string;
  readonly files: Readonly<Record<string, unknown>>;
}

const here = path.dirname(fileURLToPath(import.meta.url));
const fakeClock = path.join(here, 'fake-clock.cjs');
const baseDate = Date.UTC(2026, 0, 15, 10, 0, 0);
const dayMs = 24 * 60 * 60 * 1000;

export function runScenario(entry: string): StepSnapshot[] {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'taskbook-golden-'));
  try {
    return scenario.flatMap((step, index) => runStep(entry, home, step, index));
  } finally {
    fs.rmSync(home, { recursive: true, force: true });
  }
}

function runStep(entry: string, home: string, step: Step, index: number): StepSnapshot[] {
  if (step.config) {
    fs.writeFileSync(path.join(home, '.taskbook.json'), JSON.stringify(step.config, null, 4), 'utf8');
    return [];
  }

  if (step.mkdir) {
    fs.mkdirSync(path.join(home, step.mkdir), { recursive: true });
    return [];
  }

  const args = (step.args ?? []).map((arg) => arg.replaceAll('{HOME}', home));
  const extraEnv = Object.fromEntries(
    Object.entries(step.env ?? {}).map(([key, value]) => [key, value.replaceAll('{HOME}', home)]),
  );
  const result = spawnSync(process.execPath, ['--require', fakeClock, entry, ...args], {
    encoding: 'utf8',
    env: {
      PATH: process.env.PATH,
      HOME: home,
      TZ: 'UTC',
      LANG: 'C',
      FORCE_COLOR: '0',
      NO_UPDATE_NOTIFIER: '1',
      TASKBOOK_FAKE_NOW: new Date(baseDate + (step.day ?? 0) * dayMs).toISOString(),
      ...extraEnv,
    },
  });

  const mask = (text: string): string => text.replaceAll(home, '<HOME>');
  return [
    {
      step: index,
      args: (step.args ?? []).slice(),
      status: result.status,
      stdout: mask(result.stdout),
      stderr: mask(result.stderr),
      files: collectJsonFiles(home),
    },
  ];
}

function collectJsonFiles(home: string): Record<string, unknown> {
  const files: Record<string, unknown> = {};
  const walk = (dir: string): void => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (entry.name.endsWith('.json')) {
        const relative = path.relative(home, full);
        files[relative] = normalize(JSON.parse(fs.readFileSync(full, 'utf8')));
      }
    }
  };
  walk(home);
  return files;
}

// Єдина свідома зміна формату даних: пріоритет завжди число (дефект Д2 оригіналу).
function normalize(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(normalize);
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, inner]) => [key, key === 'priority' ? Number(inner) : normalize(inner)]),
    );
  }
  return value;
}
