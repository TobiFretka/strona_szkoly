import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { DATA_DIR } from '../config.js';

const writeQueues = new Map();

function resolveJsonPath(name) {
  if (typeof name !== 'string' || !/^[a-z0-9][a-z0-9-]{0,63}$/i.test(name)) {
    throw new TypeError('Nieprawidłowa nazwa pliku danych.');
  }

  return path.join(DATA_DIR, `${name}.json`);
}

async function runInQueue(key, operation) {
  const previous = writeQueues.get(key) ?? Promise.resolve();
  const current = previous.catch(() => undefined).then(operation);
  writeQueues.set(key, current);

  try {
    return await current;
  } finally {
    if (writeQueues.get(key) === current) writeQueues.delete(key);
  }
}

export async function readJson(name, fallbackValue = null) {
  const filePath = resolveJsonPath(name);

  try {
    const source = await readFile(filePath, 'utf8');
    return JSON.parse(source);
  } catch (error) {
    if (error.code === 'ENOENT') return structuredClone(fallbackValue);
    if (error instanceof SyntaxError) {
      throw new Error(`Plik ${name}.json zawiera niepoprawny JSON. Nie został nadpisany.`);
    }
    throw error;
  }
}

export async function writeJson(name, value) {
  const filePath = resolveJsonPath(name);

  return runInQueue(filePath, async () => {
    await mkdir(DATA_DIR, { recursive: true });
    const temporaryPath = `${filePath}.${randomUUID()}.tmp`;
    const content = `${JSON.stringify(value, null, 2)}\n`;

    try {
      await writeFile(temporaryPath, content, { encoding: 'utf8', mode: 0o600, flag: 'wx' });
      await rename(temporaryPath, filePath);
    } catch (error) {
      await rm(temporaryPath, { force: true }).catch(() => undefined);
      throw error;
    }
  });
}

export async function updateJson(name, updater, fallbackValue = null) {
  const filePath = resolveJsonPath(name);

  return runInQueue(filePath, async () => {
    const currentValue = await readJson(name, fallbackValue);
    const nextValue = await updater(structuredClone(currentValue));
    await mkdir(DATA_DIR, { recursive: true });

    const temporaryPath = `${filePath}.${randomUUID()}.tmp`;
    try {
      await writeFile(temporaryPath, `${JSON.stringify(nextValue, null, 2)}\n`, {
        encoding: 'utf8',
        mode: 0o600,
        flag: 'wx'
      });
      await rename(temporaryPath, filePath);
    } catch (error) {
      await rm(temporaryPath, { force: true }).catch(() => undefined);
      throw error;
    }

    return nextValue;
  });
}
