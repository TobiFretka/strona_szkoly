import path from 'node:path';
import { appendFile, mkdir, readdir, readFile } from 'node:fs/promises';
import { LOG_DIR } from '../config.js';

let appendQueue = Promise.resolve();

function getLogFile(date) {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  return path.join(LOG_DIR, `audit-${year}-${month}.jsonl`);
}

export async function writeAuditLog({ actor = null, action, resource = null, result = 'success', details = {} }) {
  if (typeof action !== 'string' || !/^[a-z0-9._-]{1,80}$/i.test(action)) {
    throw new TypeError('Nieprawidłowy typ zdarzenia w dzienniku.');
  }

  const timestamp = new Date();
  const record = {
    timestamp: timestamp.toISOString(),
    actor: actor ? { id: actor.id ?? null, username: actor.username ?? null } : null,
    action,
    resource,
    result,
    details
  };

  const operation = appendQueue.catch(() => undefined).then(async () => {
    await mkdir(LOG_DIR, { recursive: true });
    await appendFile(getLogFile(timestamp), `${JSON.stringify(record)}\n`, { encoding: 'utf8', mode: 0o600 });
  });

  appendQueue = operation;
  await operation;
  return record;
}

export async function readRecentAuditLogs(limit = 200) {
  const safeLimit = Math.max(1, Math.min(Number(limit) || 200, 500));
  await mkdir(LOG_DIR, { recursive: true });
  const names = (await readdir(LOG_DIR))
    .filter((name) => /^audit-\d{4}-\d{2}\.jsonl$/.test(name))
    .sort()
    .reverse()
    .slice(0, 6);

  const records = [];
  for (const name of names) {
    const source = await readFile(path.join(LOG_DIR, name), 'utf8').catch((error) => {
      if (error.code === 'ENOENT') return '';
      throw error;
    });

    for (const line of source.split(/\r?\n/)) {
      if (!line.trim()) continue;
      try {
        records.push(JSON.parse(line));
      } catch {
        // Uszkodzona linia nie może przerwać wyświetlania pozostałej historii.
      }
    }
  }

  return records
    .sort((a, b) => String(b.timestamp).localeCompare(String(a.timestamp)))
    .slice(0, safeLimit);
}
