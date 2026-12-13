import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SERVER_DIR = path.dirname(fileURLToPath(import.meta.url));
export const ROOT_DIR = path.resolve(SERVER_DIR, '..');
export const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
export const ADMIN_DIR = path.join(PUBLIC_DIR, 'admin');
export const DATA_DIR = path.join(ROOT_DIR, 'data');
export const LOG_DIR = path.join(ROOT_DIR, 'logs');
export const STORAGE_DIR = path.join(ROOT_DIR, 'storage');
export const SESSION_DIR = path.join(STORAGE_DIR, 'sessions');
export const UPLOAD_DIR = path.join(STORAGE_DIR, 'uploads');
export const BACKUP_DIR = path.join(STORAGE_DIR, 'backups');

const sessionSecret = process.env.SESSION_SECRET?.trim() ?? '';
if (sessionSecret.length < 32 || sessionSecret.includes('ZMIEN-TO-NA-LOSOWY')) {
  throw new Error(
    'Brak bezpiecznego SESSION_SECRET. Skopiuj .env.example do .env i wpisz losowy klucz o długości co najmniej 32 znaków.'
  );
}

const port = Number.parseInt(process.env.PORT ?? '3000', 10);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('Zmienna PORT musi być liczbą z zakresu 1–65535.');
}

const sessionMaxAge = Number.parseInt(process.env.SESSION_MAX_AGE_MS ?? '28800000', 10);
if (!Number.isInteger(sessionMaxAge) || sessionMaxAge < 60_000) {
  throw new Error('SESSION_MAX_AGE_MS musi wynosić co najmniej 60000.');
}

export const config = Object.freeze({
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port,
  sessionSecret,
  sessionMaxAge,
  secureCookie: process.env.SESSION_COOKIE_SECURE === 'true' || (process.env.NODE_ENV ?? 'development') === 'production',
  trustProxy: process.env.TRUST_PROXY === 'true'
});
