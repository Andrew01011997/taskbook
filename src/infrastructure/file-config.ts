// Конфігурація з ~/.taskbook.json: читається один раз за запуск
// (в оригіналі — при кожному зверненні, зокрема для кожного виконаного елемента під час виводу).
import fs from 'node:fs';
import path from 'node:path';

export interface TaskbookConfig {
  readonly taskbookDirectory: string;
  readonly displayCompleteTasks: boolean;
  readonly displayProgressOverview: boolean;
}

export const DEFAULT_CONFIG: TaskbookConfig = {
  taskbookDirectory: '~',
  displayCompleteTasks: true,
  displayProgressOverview: true,
};

export class FileConfigProvider {
  private readonly file: string;
  private readonly homeDirectory: string;

  constructor(homeDirectory: string) {
    this.homeDirectory = homeDirectory;
    this.file = path.join(homeDirectory, '.taskbook.json');
  }

  ensureExists(): void {
    if (!fs.existsSync(this.file)) {
      fs.writeFileSync(this.file, JSON.stringify(DEFAULT_CONFIG, null, 4), 'utf8');
    }
  }

  load(): TaskbookConfig {
    this.ensureExists();
    const stored = JSON.parse(fs.readFileSync(this.file, 'utf8')) as Partial<TaskbookConfig>;
    // Виправлення Д3: значення за замовчуванням підставляються до обробки «~».
    const config = { ...DEFAULT_CONFIG, ...stored };
    const directory = String(config.taskbookDirectory);
    return {
      ...config,
      taskbookDirectory: directory.startsWith('~') ? path.join(this.homeDirectory, directory.replace(/^~/, '')) : directory,
    };
  }
}
