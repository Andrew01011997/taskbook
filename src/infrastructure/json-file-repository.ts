// Repository поверх JSON-файлу: один раз читає дані, атомарно записує через тимчасовий файл.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { itemFromStored } from '../domain/item-factory.ts';
import { InMemoryItemRepository } from '../domain/item-repository.ts';

export class JsonFileItemRepository extends InMemoryItemRepository {
  private readonly file: string;
  private readonly tempDirectory: string;

  constructor(file: string, tempDirectory: string) {
    super();
    this.file = file;
    this.tempDirectory = tempDirectory;
    this.load();
  }

  private load(): void {
    if (!fs.existsSync(this.file)) {
      return;
    }
    const stored = JSON.parse(fs.readFileSync(this.file, 'utf8')) as Record<string, Record<string, unknown>>;
    for (const [key, raw] of Object.entries(stored)) {
      this.add(itemFromStored(raw, Number(key)));
    }
  }

  override save(): void {
    const data = Object.fromEntries(this.all().map((item) => [item.id, item.toJSON()]));
    const random = crypto.randomBytes(4).toString('hex');
    const tempFile = path.join(this.tempDirectory, path.basename(this.file).split('.').join(`.TEMP-${random}.`));
    fs.writeFileSync(tempFile, JSON.stringify(data, null, 4), 'utf8');
    fs.renameSync(tempFile, this.file);
  }
}
