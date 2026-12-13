import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { mkdir, writeFile } from 'node:fs/promises';
import { UPLOAD_DIR } from '../config.js';
import { readJson, writeJson } from './jsonStore.js';

export const CONTENT_RESOURCES = Object.freeze({
  news: { file: 'news', kind: 'array', maxItems: 1000, label: 'Aktualności', returnTo: '/admin/news-editor.html' },
  staff: { file: 'staff', kind: 'array', maxItems: 500, label: 'Kadra', returnTo: '/admin/staff-editor.html' },
  studentHub: { file: 'student-hub', kind: 'object', label: 'Strefa ucznia', returnTo: '/admin/student-content-editor.html' },
  directions: { file: 'directions', kind: 'array', maxItems: 100, label: 'Kierunki', returnTo: '/admin/directions-editor.html' },
  projects: { file: 'projects', kind: 'array', maxItems: 1000, label: 'Projekty', returnTo: '/admin/project-editor.html?tab=projects' },
  partners: { file: 'partners', kind: 'array', maxItems: 500, label: 'Partnerzy', returnTo: '/admin/project-editor.html?tab=partners' },
  documents: { file: 'documents', kind: 'array', maxItems: 2000, label: 'Dokumenty', returnTo: '/admin/documents-editor.html' },
  library: { file: 'library', kind: 'object', label: 'Biblioteka', returnTo: '/admin/library-editor.html' },
  homepage: { file: 'homepage', kind: 'object', label: 'Nagłówek strony głównej', returnTo: '/admin/homepage-editor.html' }
});

const MIME_EXTENSIONS = Object.freeze({
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/avif': 'avif',
  'image/gif': 'gif',
  'image/svg+xml': 'svg',
  'application/pdf': 'pdf',
  'application/msword': 'doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'application/vnd.ms-excel': 'xls',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
  'application/vnd.ms-powerpoint': 'ppt',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'pptx',
  'application/vnd.oasis.opendocument.text': 'odt',
  'application/vnd.oasis.opendocument.spreadsheet': 'ods',
  'application/zip': 'zip',
  'application/x-zip-compressed': 'zip',
  'application/vnd.rar': 'rar',
  'application/x-rar-compressed': 'rar',
  'text/plain': 'txt',
  'text/csv': 'csv',
  'application/rtf': 'rtf'
});

const IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif', 'image/svg+xml']);
const MAX_SINGLE_ASSET_BYTES = 25 * 1024 * 1024;
const MAX_TOTAL_ASSET_BYTES = 28 * 1024 * 1024;

function isPlainObject(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function validateTree(value, depth = 0) {
  if (depth > 24) throw new TypeError('Dane są zbyt głęboko zagnieżdżone.');
  if (typeof value === 'string') {
    if (value.length > 40_000_000) throw new TypeError('Jeden z tekstów lub załączników jest zbyt duży.');
    return;
  }
  if (Array.isArray(value)) {
    if (value.length > 5000) throw new TypeError('Jedna z list zawiera zbyt wiele pozycji.');
    for (const item of value) validateTree(item, depth + 1);
    return;
  }
  if (value && typeof value === 'object') {
    if (!isPlainObject(value)) throw new TypeError('Dane zawierają nieobsługiwany typ obiektu.');
    for (const [key, nested] of Object.entries(value)) {
      if (['__proto__', 'prototype', 'constructor'].includes(key)) {
        throw new TypeError('Dane zawierają niedozwolone pole.');
      }
      if (key.length > 120) throw new TypeError('Nazwa pola jest zbyt długa.');
      validateTree(nested, depth + 1);
    }
  }
}

function validateResource(resource, value) {
  const config = CONTENT_RESOURCES[resource];
  if (!config) throw new TypeError('Nieznany moduł treści.');
  if (config.kind === 'array') {
    if (!Array.isArray(value)) throw new TypeError(`Dane modułu „${config.label}” muszą być listą.`);
    if (value.length > config.maxItems) throw new TypeError(`Moduł „${config.label}” zawiera zbyt wiele pozycji.`);
    const ids = new Set();
    for (const [index, record] of value.entries()) {
      if (!isPlainObject(record) || typeof record.id !== 'string' || !record.id.trim() || record.id.length > 120) {
        throw new TypeError(`Pozycja ${index + 1} modułu „${config.label}” ma nieprawidłowy identyfikator.`);
      }
      if (ids.has(record.id)) throw new TypeError(`W module „${config.label}” występują powtórzone identyfikatory.`);
      ids.add(record.id);
    }
  } else if (!isPlainObject(value)) {
    throw new TypeError(`Dane modułu „${config.label}” muszą być obiektem.`);
  }
  validateTree(value);
  const serializedLength = Buffer.byteLength(JSON.stringify(value), 'utf8');
  if (serializedLength > 50 * 1024 * 1024) throw new TypeError('Dane modułu przekraczają limit 50 MB.');
}

function hasSignature(buffer, mime) {
  if (mime === 'image/jpeg') return buffer.length > 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  if (mime === 'image/png') return buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  if (mime === 'image/webp') return buffer.length > 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP';
  if (mime === 'image/gif') return ['GIF87a', 'GIF89a'].includes(buffer.toString('ascii', 0, 6));
  if (mime === 'image/avif') return buffer.length > 12 && buffer.toString('ascii', 4, 8) === 'ftyp' && /avif|avis/.test(buffer.toString('ascii', 8, 16));
  if (mime === 'application/pdf') return buffer.toString('ascii', 0, 5) === '%PDF-';
  if (mime === 'image/svg+xml') {
    const text = buffer.toString('utf8').trim();
    if (!/^<\?xml[\s\S]*?<svg\b|^<svg\b/i.test(text)) return false;
    if (/<script\b|<foreignObject\b|\bon[a-z]+\s*=|javascript:|<!entity|<!doctype/i.test(text)) return false;
    if (/(?:href|xlink:href)\s*=\s*["']\s*(?:https?:|\/\/|javascript:)/i.test(text)) return false;
    return true;
  }
  // Office Open XML, ODF and ZIP/RAR containers are not executed by the website.
  if (['application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/vnd.openxmlformats-officedocument.presentationml.presentation', 'application/vnd.oasis.opendocument.text', 'application/vnd.oasis.opendocument.spreadsheet', 'application/zip', 'application/x-zip-compressed'].includes(mime)) {
    return buffer.length > 4 && buffer[0] === 0x50 && buffer[1] === 0x4b;
  }
  if (['application/msword', 'application/vnd.ms-excel', 'application/vnd.ms-powerpoint'].includes(mime)) {
    return buffer.length > 8 && buffer.subarray(0, 8).equals(Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]));
  }
  if (mime === 'text/plain' || mime === 'text/csv' || mime === 'application/rtf') {
    return !buffer.subarray(0, Math.min(buffer.length, 256)).includes(0);
  }
  if (mime === 'application/vnd.rar' || mime === 'application/x-rar-compressed') {
    return buffer.length > 7 && buffer.subarray(0, 7).equals(Buffer.from([0x52, 0x61, 0x72, 0x21, 0x1a, 0x07, 0x00]));
  }
  return false;
}

async function persistDataUrl(dataUrl, counters) {
  const match = /^data:([a-z0-9.+-]+\/[a-z0-9.+-]+)(?:;charset=[^;,]+)?;base64,([a-z0-9+/=\r\n]+)$/i.exec(dataUrl);
  if (!match) throw new TypeError('Załącznik ma nieprawidłowy format danych.');
  const mime = match[1].toLowerCase();
  const extension = MIME_EXTENSIONS[mime];
  if (!extension) throw new TypeError(`Typ pliku „${mime}” nie jest obsługiwany przez serwer.`);

  const encoded = match[2].replace(/\s/g, '');
  if (encoded.length > Math.ceil(MAX_SINGLE_ASSET_BYTES * 4 / 3) + 8) throw new TypeError('Załącznik przekracza limit 25 MB.');
  const buffer = Buffer.from(encoded, 'base64');
  if (!buffer.length || buffer.length > MAX_SINGLE_ASSET_BYTES) throw new TypeError('Załącznik jest pusty albo przekracza limit 25 MB.');
  if (counters.totalBytes + buffer.length > MAX_TOTAL_ASSET_BYTES) throw new TypeError('Łączny rozmiar przesyłanych załączników przekracza limit 28 MB.');
  if (!hasSignature(buffer, mime)) throw new TypeError(`Zawartość pliku nie zgadza się z deklarowanym typem ${mime}.`);

  await mkdir(UPLOAD_DIR, { recursive: true });
  const filename = `${randomUUID()}.${extension}`;
  await writeFile(path.join(UPLOAD_DIR, filename), buffer, { flag: 'wx', mode: 0o600 });
  counters.totalBytes += buffer.length;
  counters.files += 1;
  return `/media/${filename}`;
}

async function moveEmbeddedAssets(value, counters, depth = 0) {
  if (depth > 24) throw new TypeError('Dane są zbyt głęboko zagnieżdżone.');
  if (Array.isArray(value)) {
    const result = [];
    for (const item of value) result.push(await moveEmbeddedAssets(item, counters, depth + 1));
    return result;
  }
  if (!value || typeof value !== 'object') return value;

  const result = {};
  const hasNewDocumentFile = typeof value.fileDataUrl === 'string' && value.fileDataUrl.startsWith('data:');
  for (const [key, nested] of Object.entries(value)) {
    if (key === 'fileUrl' && hasNewDocumentFile) continue;
    if (typeof nested === 'string' && nested.startsWith('data:')) {
      const persistedUrl = await persistDataUrl(nested, counters);
      if (key === 'fileDataUrl') {
        result.fileUrl = persistedUrl;
      } else {
        result[key] = persistedUrl;
      }
    } else {
      result[key] = await moveEmbeddedAssets(nested, counters, depth + 1);
    }
  }
  return result;
}

export async function readAllContentState() {
  const state = {};
  await Promise.all(Object.entries(CONTENT_RESOURCES).map(async ([resource, config]) => {
    state[resource] = await readJson(config.file, null);
  }));
  return state;
}

export async function readContentResource(resource) {
  const config = CONTENT_RESOURCES[resource];
  if (!config) throw new TypeError('Nieznany moduł treści.');
  return readJson(config.file, null);
}

export async function saveContentResource(resource, payload) {
  const config = CONTENT_RESOURCES[resource];
  if (!config) throw new TypeError('Nieznany moduł treści.');
  validateResource(resource, payload);
  const counters = { files: 0, totalBytes: 0 };
  const persisted = await moveEmbeddedAssets(payload, counters);
  validateResource(resource, persisted);
  await writeJson(config.file, persisted);
  return { data: persisted, uploadedFiles: counters.files, uploadedBytes: counters.totalBytes };
}

export async function saveContentBatch(payload) {
  if (!isPlainObject(payload)) throw new TypeError('Nieprawidłowy zestaw danych do zapisu.');
  const resources = Object.keys(payload);
  if (!resources.length || resources.some((resource) => !['projects', 'partners'].includes(resource))) {
    throw new TypeError('Dozwolony zapis łączony dotyczy tylko projektów i partnerów.');
  }
  const persisted = {};
  const counters = { files: 0, totalBytes: 0 };
  for (const resource of resources) {
    validateResource(resource, payload[resource]);
    persisted[resource] = await moveEmbeddedAssets(payload[resource], counters);
    validateResource(resource, persisted[resource]);
  }
  for (const resource of resources) await writeJson(CONTENT_RESOURCES[resource].file, persisted[resource]);
  return { data: persisted, uploadedFiles: counters.files, uploadedBytes: counters.totalBytes };
}

export function getContentResourceConfig(resource) {
  return CONTENT_RESOURCES[resource] ?? null;
}
