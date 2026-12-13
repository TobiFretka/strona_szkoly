import express from 'express';
import { randomBytes } from 'node:crypto';
import { mkdir, readFile } from 'node:fs/promises';
import session from 'express-session';
import createFileStore from 'session-file-store';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import path from 'node:path';
import adminRoutes from './routes/adminRoutes.js';
import { requireCsrf } from './middleware/security.js';
import { createContactSubmission, readContactDetails } from './services/contactService.js';
import { readFooterSettings, SOCIAL_PLATFORMS } from './services/footerService.js';
import { writeAuditLog } from './services/auditService.js';
import { readAllContentState } from './services/contentService.js';
import {
  BACKUP_DIR, DATA_DIR, LOG_DIR, PUBLIC_DIR, SESSION_DIR, STORAGE_DIR, UPLOAD_DIR, config
} from './config.js';

const app = express();
const FileStore = createFileStore(session);

if (config.trustProxy) app.set('trust proxy', 1);
app.disable('x-powered-by');

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      baseUri: ["'self'"],
      formAction: ["'self'"],
      frameAncestors: ["'none'"],
      objectSrc: ["'none'"],
      imgSrc: ["'self'", 'data:', 'blob:', 'https:'],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      fontSrc: ["'self'", 'data:', 'https:'],
      connectSrc: ["'self'"]
    }
  }
}));

app.use(express.urlencoded({ extended: false, limit: '64mb', parameterLimit: 2000 }));

app.use(session({
  name: 'zst.sid',
  store: new FileStore({
    path: SESSION_DIR,
    secret: config.sessionSecret,
    ttl: Math.floor(config.sessionMaxAge / 1000),
    retries: 0,
    reapInterval: 60 * 60,
    logFn: () => undefined
  }),
  secret: config.sessionSecret,
  resave: false,
  saveUninitialized: false,
  rolling: true,
  cookie: {
    httpOnly: true,
    secure: config.secureCookie,
    sameSite: 'lax',
    maxAge: config.sessionMaxAge
  }
}));

app.use('/admin', adminRoutes);

app.get('/healthz', (req, res) => {
  res.type('text/plain').send('ZST Node server is running.');
});

const contactSubmissionLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 6,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: 'Wysłano zbyt wiele wiadomości. Spróbuj ponownie później.'
});

app.post('/contact/submit', contactSubmissionLimiter, requireCsrf, async (req, res, next) => {
  try {
    // Honeypot: bot-like submissions are accepted silently but not stored.
    if (String(req.body?.website ?? '').trim()) return res.redirect('/contact.html?sent=1');
    const record = await createContactSubmission(req.body ?? {});
    await writeAuditLog({
      actor: null,
      action: 'contact.submission_received',
      resource: record.id,
      result: 'success',
      details: { hasName: Boolean(record.name), hasEmail: Boolean(record.email), messageLength: record.message.length }
    });
    return res.redirect('/contact.html?sent=1');
  } catch (error) {
    if (error instanceof TypeError) return res.redirect('/contact.html?sent=invalid');
    return next(error);
  }
});

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[character]);
}

const SOCIAL_ICONS = Object.freeze({
  facebook: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M13.45 21v-8.2h2.76l.41-3.2h-3.17V7.56c0-.93.27-1.56 1.59-1.56h1.7V3.14c-.29-.04-1.3-.14-2.48-.14-2.45 0-4.13 1.5-4.13 4.26V9.6H7.35v3.2h2.78V21z"/></svg>',
  instagram: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="3.3" y="3.3" width="17.4" height="17.4" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4.1" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.6" cy="6.7" r="1.2"/></svg>',
  tiktok: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M15.2 3h3c.16 1.53 1.03 2.92 2.45 3.64v3.05a8.6 8.6 0 0 1-5.45-1.87v7.06a6.05 6.05 0 1 1-6.05-6.05c.43 0 .85.05 1.25.14v3.18a2.97 2.97 0 1 0 1.77 2.73V3z"/></svg>',
  youtube: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M23.2 7.1a3 3 0 0 0-2.1-2.13C19.25 4.45 12 4.45 12 4.45s-7.25 0-9.1.52A3 3 0 0 0 .8 7.1 31 31 0 0 0 .3 12a31 31 0 0 0 .5 4.9 3 3 0 0 0 2.1 2.13c1.85.52 9.1.52 9.1.52s7.25 0 9.1-.52a3 3 0 0 0 2.1-2.13 31 31 0 0 0 .5-4.9 31 31 0 0 0-.5-4.9ZM9.7 15.5v-7l6.1 3.5z"/></svg>',
  linkedin: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5.2 8.6a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM3.5 10h3.4v10.5H3.5zm5.4 0h3.2v1.44h.05A3.5 3.5 0 0 1 15.3 9.8c3.5 0 4.15 2.3 4.15 5.3v5.4h-3.4v-4.8c0-1.15-.02-2.63-1.6-2.63-1.6 0-1.85 1.25-1.85 2.55v4.88H8.9z"/></svg>',
  x: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M18.9 2H22l-6.78 7.75L23.2 22h-6.25l-4.9-7.1L5.84 22H2.7l7.25-8.3L2.3 2h6.4l4.42 6.55zm-1.1 18h1.73L7.8 3.9H5.94z"/></svg>'
});

function renderFooterSocials(footerSettings) {
  const links = (footerSettings.socialLinks ?? []).filter((item) => item.enabled && item.url && SOCIAL_PLATFORMS[item.platform]);
  const contents = links.length
    ? `<nav class="footer-social-links" aria-label="Profile społecznościowe">${links.map((item) => {
      const label = SOCIAL_PLATFORMS[item.platform].label;
      return `<a class="footer-social-link" href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer" aria-label="${escapeHtml(label)} — otwiera się w nowej karcie" title="${escapeHtml(label)}">${SOCIAL_ICONS[item.platform]}</a>`;
    }).join('')}</nav>`
    : '<p class="footer-social-empty">Oficjalne profile społecznościowe zostaną dodane.</p>';
  return `<div class="site-footer__social"><h2 class="site-footer__heading">Media społecznościowe</h2>${contents}</div>`;
}

const MEDIA_TYPES = Object.freeze({
  jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', avif: 'image/avif', gif: 'image/gif', svg: 'image/svg+xml',
  pdf: 'application/pdf', doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls: 'application/vnd.ms-excel', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  ppt: 'application/vnd.ms-powerpoint', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  odt: 'application/vnd.oasis.opendocument.text', ods: 'application/vnd.oasis.opendocument.spreadsheet',
  zip: 'application/zip', rar: 'application/vnd.rar', txt: 'text/plain; charset=utf-8', csv: 'text/csv; charset=utf-8', rtf: 'application/rtf'
});

app.get('/media/:filename', async (req, res, next) => {
  const filename = String(req.params.filename || '');
  if (!/^[a-f0-9-]{36}\.[a-z0-9]{2,5}$/i.test(filename)) return res.status(404).send('Nie znaleziono pliku.');
  const extension = path.extname(filename).slice(1).toLowerCase();
  const contentType = MEDIA_TYPES[extension];
  if (!contentType) return res.status(404).send('Nie znaleziono pliku.');
  try {
    const content = await readFile(path.join(UPLOAD_DIR, filename));
    res.setHeader('Content-Type', contentType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-site');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    if (extension === 'svg') res.setHeader('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; sandbox");
    if (!contentType.startsWith('image/')) {
      res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(filename)}`);
    }
    return res.send(content);
  } catch (error) {
    if (error.code === 'ENOENT') return res.status(404).send('Nie znaleziono pliku.');
    return next(error);
  }
});

// Public HTML pages are rendered by Express so shared server data can be included
// without a separate JSON API or browser-side fetch requests.
app.use(async (req, res, next) => {
  if (req.method !== 'GET' || req.path.startsWith('/admin')) return next();
  let requestedPath;
  try {
    requestedPath = req.path === '/' ? 'index.html' : decodeURIComponent(req.path.slice(1));
  } catch {
    return res.status(400).send('Nieprawidłowy adres.');
  }
  if (!requestedPath.toLowerCase().endsWith('.html')) return next();

  const filePath = path.resolve(PUBLIC_DIR, requestedPath);
  if (!filePath.startsWith(`${PUBLIC_DIR}${path.sep}`)) return res.status(403).send('Brak dostępu.');

  try {
    let html = await readFile(filePath, 'utf8');
    const [footerSettings, contentState] = await Promise.all([readFooterSettings(), readAllContentState()]);
    html = html.replaceAll('<div data-server-footer-socials></div>', renderFooterSocials(footerSettings));

    const state = { ...contentState };
    if (requestedPath.toLowerCase() === 'contact.html') {
      if (!req.session.csrfToken) req.session.csrfToken = randomBytes(32).toString('hex');
      state.contactDetails = await readContactDetails();
      state.csrfToken = req.session.csrfToken;
      html = html.replaceAll('__ZST_PUBLIC_CSRF__', escapeHtml(req.session.csrfToken));
    }

    const bridgeAssets = '<link rel="stylesheet" href="/css/server-bridge.css"><script src="/js/server-bridge.js" defer></script>';
    const stateMarkup = `<textarea id="zst-server-state" hidden>${escapeHtml(JSON.stringify(state))}</textarea>`;
    html = html.replace(/<head([^>]*)>/i, (match) => `${match}${bridgeAssets}`);
    html = html.replace('</body>', `${stateMarkup}</body>`);

    res.setHeader('Cache-Control', 'no-store');
    return res.type('html').send(html);
  } catch (error) {
    if (error.code === 'ENOENT') return next();
    return next(error);
  }
});

app.use(express.static(PUBLIC_DIR, {
  index: 'index.html',
  dotfiles: 'deny',
  fallthrough: true,
  maxAge: config.nodeEnv === 'production' ? '1h' : 0,
  setHeaders: (res, filePath) => {
    if (filePath.startsWith(`${path.join(PUBLIC_DIR, 'admin')}${path.sep}`)) {
      res.setHeader('Cache-Control', 'no-store');
    }
  }
}));

app.use((req, res) => {
  res.status(404).send('Nie znaleziono takiej strony.');
});

app.use((error, req, res, next) => {
  console.error('[server-error]', error);
  writeAuditLog({
    actor: req.session?.admin ?? null,
    action: 'server.request_error',
    resource: req.path,
    result: 'failure',
    details: { message: String(error.message ?? 'Unknown error').slice(0, 300) }
  }).catch((logError) => console.error('[audit-write-error]', logError));

  if (res.headersSent) return next(error);
  return res.status(500).send('Wystąpił błąd serwera. Szczegóły zapisano w logu serwera.');
});

async function start() {
  await Promise.all([
    DATA_DIR, LOG_DIR, STORAGE_DIR, SESSION_DIR, UPLOAD_DIR, BACKUP_DIR
  ].map((directory) => mkdir(directory, { recursive: true })));

  const server = app.listen(config.port, () => {
    console.log(`ZST server działa: http://localhost:${config.port}`);
    console.log(`Panel: http://localhost:${config.port}/admin/login`);
    console.log(`Środowisko: ${config.nodeEnv}`);
  });

  const shutdown = (signal) => {
    console.log(`\n${signal}: zamykanie serwera...`);
    server.close(() => process.exit(0));
  };

  process.once('SIGINT', () => shutdown('SIGINT'));
  process.once('SIGTERM', () => shutdown('SIGTERM'));
}

start().catch((error) => {
  console.error('Nie udało się uruchomić serwera:', error);
  process.exit(1);
});
