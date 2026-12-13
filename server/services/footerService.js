import { randomUUID } from 'node:crypto';
import { readJson, writeJson } from './jsonStore.js';

export const SOCIAL_PLATFORMS = Object.freeze({
  facebook: { label: 'Facebook' },
  instagram: { label: 'Instagram' },
  tiktok: { label: 'TikTok' },
  youtube: { label: 'YouTube' },
  linkedin: { label: 'LinkedIn' },
  x: { label: 'X' }
});

const DEFAULT_FOOTER_SETTINGS = Object.freeze({
  socialLinks: [
    { id: 'facebook', platform: 'facebook', url: '', enabled: false },
    { id: 'instagram', platform: 'instagram', url: '', enabled: false },
    { id: 'tiktok', platform: 'tiktok', url: '', enabled: false }
  ]
});

function normalizeSocialLinks(input) {
  if (!Array.isArray(input) || input.length > 12) {
    throw new TypeError('Nieprawidłowa lista profili społecznościowych (maksymalnie 12 pozycji).');
  }

  const seenIds = new Set();
  return input.map((item, index) => {
    const platform = String(item?.platform ?? '').trim().toLowerCase();
    if (!Object.hasOwn(SOCIAL_PLATFORMS, platform)) {
      throw new TypeError(`Nieobsługiwany serwis społecznościowy w pozycji ${index + 1}.`);
    }

    const rawUrl = String(item?.url ?? '').trim();
    let url = '';
    if (rawUrl) {
      let parsed;
      try {
        parsed = new URL(rawUrl);
      } catch {
        throw new TypeError(`Adres profilu ${SOCIAL_PLATFORMS[platform].label} nie jest poprawnym URL-em.`);
      }
      if (!['https:', 'http:'].includes(parsed.protocol)) {
        throw new TypeError(`Adres profilu ${SOCIAL_PLATFORMS[platform].label} musi zaczynać się od http:// lub https://.`);
      }
      url = parsed.href;
    }

    const enabled = item?.enabled === true || item?.enabled === 'true' || item?.enabled === 'on';
    if (enabled && !url) {
      throw new TypeError(`Dodaj adres profilu ${SOCIAL_PLATFORMS[platform].label} albo wyłącz jego widoczność.`);
    }

    let id = String(item?.id ?? '').trim();
    if (!/^[a-zA-Z0-9_-]{1,80}$/.test(id) || seenIds.has(id)) id = randomUUID();
    seenIds.add(id);
    return { id, platform, url, enabled };
  });
}

export async function readFooterSettings() {
  const saved = await readJson('footer', null);
  if (saved === null) return structuredClone(DEFAULT_FOOTER_SETTINGS);
  return { socialLinks: normalizeSocialLinks(saved.socialLinks ?? DEFAULT_FOOTER_SETTINGS.socialLinks) };
}

export async function saveFooterSettings(input) {
  if (!input || typeof input !== 'object') throw new TypeError('Nieprawidłowe ustawienia stopki.');
  const normalized = { socialLinks: normalizeSocialLinks(input.socialLinks) };
  await writeJson('footer', normalized);
  return normalized;
}
