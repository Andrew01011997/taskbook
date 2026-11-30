// Структура каталогу даних: storage/, archive/, .temp/.
import fs from 'node:fs';
import path from 'node:path';
import { JsonFileItemRepository } from './json-file-repository.ts';

export class TaskbookWorkspace {
  readonly items: JsonFileItemRepository;
  readonly archive: JsonFileItemRepository;

  constructor(root: string) {
    const storageDirectory = path.join(root, 'storage');
    const archiveDirectory = path.join(root, 'archive');
    const tempDirectory = path.join(root, '.temp');

    for (const directory of [root, storageDirectory, archiveDirectory, tempDirectory]) {
      fs.mkdirSync(directory, { recursive: true });
    }
    for (const leftover of fs.readdirSync(tempDirectory)) {
      fs.unlinkSync(path.join(tempDirectory, leftover));
    }

    this.items = new JsonFileItemRepository(path.join(storageDirectory, 'storage.json'), tempDirectory);
    this.archive = new JsonFileItemRepository(path.join(archiveDirectory, 'archive.json'), tempDirectory);
  }
}
