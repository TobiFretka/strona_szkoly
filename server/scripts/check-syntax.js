import { readdir } from 'node:fs/promises';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const TARGETS = [path.join(ROOT, 'server'), path.join(ROOT, 'public', 'js')];

async function collectJavaScript(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await collectJavaScript(fullPath));
    else if (entry.isFile() && entry.name.endsWith('.js')) files.push(fullPath);
  }
  return files;
}

const files = (await Promise.all(TARGETS.map(collectJavaScript))).flat().sort();
const failures = [];
for (const file of files) {
  const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  if (result.status !== 0) {
    failures.push({ file: path.relative(ROOT, file), output: `${result.stdout || ''}${result.stderr || ''}`.trim() });
  }
}

if (failures.length) {
  for (const failure of failures) {
    process.stderr.write(`\n[BLAD] ${failure.file}\n${failure.output}\n`);
  }
  process.exitCode = 1;
} else {
  process.stdout.write(`OK: składnia ${files.length} plików JavaScript.\n`);
}
