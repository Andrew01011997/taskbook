// Записує еталонний знімок поведінки: node test/characterization/record.ts <точка входу CLI>
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runScenario } from './harness.ts';

const entry = process.argv[2];
if (!entry) {
  console.error('Usage: node test/characterization/record.ts <cli entry>');
  process.exit(1);
}

const target = path.join(path.dirname(fileURLToPath(import.meta.url)), 'golden.json');
const snapshot = runScenario(path.resolve(entry));
fs.writeFileSync(target, JSON.stringify(snapshot, null, 2) + '\n', 'utf8');
console.log(`Recorded ${snapshot.length} steps to ${path.relative(process.cwd(), target)}`);
