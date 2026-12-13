import express from 'express';
import { randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { rateLimit } from 'express-rate-limit';
import { ADMIN_DIR } from '../config.js';
import { writeAuditLog, readRecentAuditLogs } from '../services/auditService.js';
import { findUserByUsername, verifyPassword } from '../services/userService.js';
import { readContactDetails, readContactSubmissions, saveContactDetails, updateContactSubmissionStatus, deleteContactSubmission } from '../services/contactService.js';
import { readFooterSettings, saveFooterSettings } from '../services/footerService.js';
import { readAllContentState, saveContentResource, saveContentBatch, getContentResourceConfig } from '../services/contentService.js';
import { ensureCsrfToken, requireAdmin, requireCsrf } from '../middleware/security.js';

const router = express.Router();

// Admin pages and forms may contain private messages and session-specific CSRF tokens.
router.use((req, res, next) => {
  res.setHeader('Cache-Control', 'no-store, private');
  next();
});

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 8,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: 'Zbyt wiele prób logowania. Odczekaj 15 minut i spróbuj ponownie.'
});

const DUMMY_PASSWORD_HASH = '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy';

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[character]);
}

function loginPage({ csrfToken, errorMessage = '' }) {
  return `<!doctype html>
<html lang="pl">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#82bb23">
  <title>Logowanie do panelu — ZST</title>
  <link rel="stylesheet" href="/css/server-login.css">
</head>
<body>
  <main class="login-card">
    <a class="login-back" href="/">← Strona publiczna</a>
    <p class="login-eyebrow">Zespół Szkół Technicznych</p>
    <h1>Panel administracyjny</h1>
    <p class="login-description">Zaloguj się na swoje konto, aby zarządzać witryną.</p>
    ${errorMessage ? `<p class="login-error" role="alert">${escapeHtml(errorMessage)}</p>` : ''}
    <form method="post" action="/admin/login" autocomplete="on">
      <input type="hidden" name="_csrf" value="${escapeHtml(csrfToken)}">
      <label for="username">Login</label>
      <input id="username" name="username" type="text" minlength="3" maxlength="32" autocomplete="username" required autofocus>
      <label for="password">Hasło</label>
      <input id="password" name="password" type="password" autocomplete="current-password" required>
      <button type="submit">Zaloguj się</button>
    </form>
    <p class="login-footnote">Dostęp wyłącznie dla upoważnionych administratorów.</p>
  </main>
</body>
</html>`;
}

function withServerState(html, state, csrfToken) {
  const stateMarkup = `<textarea id="zst-server-state" hidden>${escapeHtml(JSON.stringify({ ...state, csrfToken }))}</textarea>`;
  const bridgeAssets = '<link rel="stylesheet" href="/css/server-bridge.css"><script src="/js/server-bridge.js" defer></script>';
  return html
    .replace(/<head([^>]*)>/i, (match) => `${match}${bridgeAssets}`)
    .replaceAll('__ZST_CSRF_TOKEN__', escapeHtml(csrfToken))
    .replace('</body>', `${stateMarkup}</body>`);
}

async function sendAdminPage(res, filename, state, csrfToken) {
  const [html, contentState] = await Promise.all([
    readFile(path.join(ADMIN_DIR, filename), 'utf8'),
    readAllContentState()
  ]);
  return res.type('html').send(withServerState(html, { ...contentState, ...state }, csrfToken));
}

function parsePayload(value, label) {
  if (typeof value !== 'string' || value.length > 50_000_000) {
    throw new TypeError(`Brak poprawnych danych formularza: ${label}.`);
  }
  try {
    return JSON.parse(value);
  } catch {
    throw new TypeError(`Nie udało się odczytać danych formularza: ${label}.`);
  }
}

function formatDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value ?? '—');
  return new Intl.DateTimeFormat('pl-PL', {
    dateStyle: 'medium',
    timeStyle: 'medium',
    timeZone: 'Europe/Warsaw'
  }).format(date);
}

function historyPage(records) {
  const rows = records.map((record) => {
    const username = record.actor?.username ?? 'System / niezalogowany';
    const resultLabel = record.result === 'success' ? 'Sukces' : 'Niepowodzenie';
    const details = record.details && Object.keys(record.details).length
      ? JSON.stringify(record.details)
      : '—';

    return `<tr>
      <td>${escapeHtml(formatDate(record.timestamp))}</td>
      <td>${escapeHtml(username)}</td>
      <td><code>${escapeHtml(record.action)}</code></td>
      <td>${escapeHtml(record.resource ?? '—')}</td>
      <td>${escapeHtml(resultLabel)}</td>
      <td><code>${escapeHtml(details)}</code></td>
    </tr>`;
  }).join('');

  return `<!doctype html>
<html lang="pl">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Historia działań — ZST</title>
  <link rel="stylesheet" href="/css/server-login.css">
</head>
<body class="history-page">
  <main class="history-card">
    <nav class="history-nav"><a href="/admin/">← Wróć do panelu</a><a href="/admin/logout">Wyloguj</a></nav>
    <p class="login-eyebrow">Panel administracyjny</p>
    <h1>Historia działań</h1>
    <p class="login-description">Dziennik jest dostępny wyłącznie do odczytu. Wyświetlono maksymalnie ${records.length} ostatnich zdarzeń.</p>
    <div class="history-table-wrap">
      <table>
        <thead><tr><th>Data</th><th>Użytkownik</th><th>Zdarzenie</th><th>Obiekt</th><th>Wynik</th><th>Szczegóły</th></tr></thead>
        <tbody>${rows || '<tr><td colspan="6">Brak zapisanych zdarzeń.</td></tr>'}</tbody>
      </table>
    </div>
    <p class="login-footnote">Wpisów nie można edytować ani usuwać z poziomu aplikacji.</p>
  </main>
</body>
</html>`;
}

router.get('/login', loginLimiter, ensureCsrfToken, (req, res) => {
  if (req.session.admin?.id) return res.redirect('/admin/');
  return res.type('html').send(loginPage({ csrfToken: res.locals.csrfToken }));
});

router.post('/login', loginLimiter, ensureCsrfToken, requireCsrf, async (req, res, next) => {
  try {
    const username = String(req.body.username ?? '').trim().toLowerCase();
    const password = String(req.body.password ?? '');
    const user = await findUserByUsername(username);
    const passwordMatches = user
      ? await verifyPassword(user, password)
      : await verifyPassword({ passwordHash: DUMMY_PASSWORD_HASH }, password);

    if (!user || !passwordMatches) {
      await writeAuditLog({
        actor: { id: null, username: username || null },
        action: 'auth.login_failed',
        resource: 'admin-session',
        result: 'failure',
        details: { reason: 'invalid_credentials' }
      });
      return res.status(401).type('html').send(loginPage({
        csrfToken: res.locals.csrfToken,
        errorMessage: 'Nieprawidłowy login lub hasło.'
      }));
    }

    await new Promise((resolve, reject) => {
      req.session.regenerate((error) => error ? reject(error) : resolve());
    });

    req.session.admin = { id: user.id, username: user.username, role: 'admin' };
    // Rotate the CSRF token together with the session after authentication.
    req.session.csrfToken = randomBytes(32).toString('hex');

    await writeAuditLog({
      actor: req.session.admin,
      action: 'auth.login_success',
      resource: 'admin-session',
      result: 'success'
    });

    await new Promise((resolve, reject) => {
      req.session.save((error) => error ? reject(error) : resolve());
    });

    return res.redirect('/admin/');
  } catch (error) {
    return next(error);
  }
});

router.use(requireAdmin);
router.use(ensureCsrfToken);

router.get('/logout', (req, res) => {
  res.type('html').send(`<!doctype html>
<html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Wylogowanie — ZST</title><link rel="stylesheet" href="/css/server-login.css"></head>
<body><main class="login-card"><p class="login-eyebrow">Panel administracyjny</p><h1>Wylogować się?</h1><p class="login-description">Zakończysz bieżącą sesję na tym urządzeniu.</p>
<form method="post" action="/admin/logout"><input type="hidden" name="_csrf" value="${escapeHtml(res.locals.csrfToken)}"><button type="submit">Wyloguj</button></form><p class="login-footnote"><a href="/admin/">Wróć do panelu</a></p></main></body></html>`);
});

router.post('/logout', requireCsrf, async (req, res, next) => {
  const actor = req.session.admin;
  try {
    await writeAuditLog({ actor, action: 'auth.logout', resource: 'admin-session', result: 'success' });
    await new Promise((resolve, reject) => {
      req.session.destroy((error) => error ? reject(error) : resolve());
    });
    res.clearCookie('zst.sid');
    return res.redirect('/admin/login');
  } catch (error) {
    return next(error);
  }
});

router.get('/history', async (req, res, next) => {
  try {
    await writeAuditLog({
      actor: req.session.admin,
      action: 'audit.history_viewed',
      resource: 'audit-log',
      result: 'success'
    });
    const records = await readRecentAuditLogs(200);
    return res.type('html').send(historyPage(records));
  } catch (error) {
    return next(error);
  }
});

router.use((req, res, next) => {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  return requireCsrf(req, res, next);
});

async function renderAdminDashboard(req, res, next) {
  try {
    const submissions = await readContactSubmissions();
    const newContactCount = submissions.filter((record) => record.status === 'new').length;
    return sendAdminPage(res, 'index.html', { newContactCount }, res.locals.csrfToken);
  } catch (error) {
    return next(error);
  }
}

router.get('/', renderAdminDashboard);
router.get('/index.html', renderAdminDashboard);

router.get('/contact-inbox.html', async (req, res, next) => {
  try {
    const [contactDetails, contactSubmissions] = await Promise.all([
      readContactDetails(),
      readContactSubmissions()
    ]);
    const selected = String(req.query.selected ?? '');
    return sendAdminPage(res, 'contact-inbox.html', {
      contactDetails,
      contactSubmissions,
      selectedSubmissionId: selected.slice(0, 100)
    }, res.locals.csrfToken);
  } catch (error) {
    return next(error);
  }
});

router.get('/footer-editor.html', async (req, res, next) => {
  try {
    const footerSettings = await readFooterSettings();
    return sendAdminPage(res, 'footer-editor.html', { footerSettings }, res.locals.csrfToken);
  } catch (error) {
    return next(error);
  }
});

const DATA_EDITOR_PAGES = Object.freeze({
  'news-editor': 'news-editor.html',
  'staff-editor': 'staff-editor.html',
  'student-content-editor': 'student-content-editor.html',
  'directions-editor': 'directions-editor.html',
  'project-editor': 'project-editor.html',
  'documents-editor': 'documents-editor.html',
  'library-editor': 'library-editor.html',
  'homepage-editor': 'homepage-editor.html'
});

router.get('/:page.html', async (req, res, next) => {
  const filename = DATA_EDITOR_PAGES[req.params.page];
  if (!filename) return next();
  try {
    return await sendAdminPage(res, filename, {}, res.locals.csrfToken);
  } catch (error) {
    return next(error);
  }
});

router.post('/contact/settings', async (req, res, next) => {
  try {
    const nextDetails = parsePayload(req.body.payload, 'Kontakt');
    const previousDetails = await readContactDetails();
    const saved = await saveContactDetails(nextDetails);
    const changedFields = Object.keys(saved).filter((key) => JSON.stringify(previousDetails[key]) !== JSON.stringify(saved[key]));
    await writeAuditLog({
      actor: req.session.admin,
      action: 'contact.settings_updated',
      resource: 'contact-page',
      result: 'success',
      details: { changedFields }
    });
    return res.redirect('/admin/contact-inbox.html?tab=settings&saved=1#contact-settings-panel');
  } catch (error) {
    if (error instanceof TypeError) return res.status(400).type('text').send(error.message);
    return next(error);
  }
});

router.post('/contact/submission/status', async (req, res, next) => {
  try {
    const id = String(req.body.id ?? '').slice(0, 100);
    const status = String(req.body.status ?? '');
    const result = await updateContactSubmissionStatus(id, status);
    if (result.found) {
      await writeAuditLog({
        actor: req.session.admin,
        action: 'contact.submission_status_changed',
        resource: id,
        result: 'success',
        details: { previousStatus: result.previousStatus, status: result.status }
      });
    }
    const query = result.found ? `?selected=${encodeURIComponent(id)}&tab=inbox` : '?tab=inbox';
    return res.redirect(`/admin/contact-inbox.html${query}#contact-inbox-section`);
  } catch (error) {
    if (error instanceof TypeError) return res.status(400).type('text').send(error.message);
    return next(error);
  }
});

router.post('/contact/submission/delete', async (req, res, next) => {
  try {
    const id = String(req.body.id ?? '').slice(0, 100);
    const deleted = await deleteContactSubmission(id);
    if (deleted) {
      await writeAuditLog({
        actor: req.session.admin,
        action: 'contact.submission_deleted',
        resource: id,
        result: 'success'
      });
    }
    return res.redirect('/admin/contact-inbox.html?tab=inbox#contact-inbox-section');
  } catch (error) {
    return next(error);
  }
});

router.post('/footer', async (req, res, next) => {
  try {
    const payload = parsePayload(req.body.payload, 'stopka');
    const saved = await saveFooterSettings(payload);
    await writeAuditLog({
      actor: req.session.admin,
      action: 'footer.social_links_updated',
      resource: 'site-footer',
      result: 'success',
      details: {
        totalLinks: saved.socialLinks.length,
        visibleLinks: saved.socialLinks.filter((item) => item.enabled).length
      }
    });
    return res.redirect('/admin/footer-editor.html?saved=1');
  } catch (error) {
    if (error instanceof TypeError) return res.status(400).type('text').send(error.message);
    return next(error);
  }
});

router.post('/content/:resource/save', async (req, res, next) => {
  const resource = String(req.params.resource || '');
  const resourceConfig = getContentResourceConfig(resource);
  if (!resourceConfig) return res.status(404).type('text').send('Nie znaleziono modułu danych.');

  try {
    const payload = parsePayload(req.body.payload, resourceConfig.label);
    const previous = await readAllContentState();
    const saved = await saveContentResource(resource, payload);
    const previousValue = previous[resource];
    const recordCount = Array.isArray(saved.data) ? saved.data.length : null;
    await writeAuditLog({
      actor: req.session.admin,
      action: `${resource}.content_saved`,
      resource,
      result: 'success',
      details: {
        recordCount,
        previousRecordCount: Array.isArray(previousValue) ? previousValue.length : null,
        uploadedFiles: saved.uploadedFiles,
        uploadedBytes: saved.uploadedBytes
      }
    });
    return res.redirect(`${resourceConfig.returnTo}${resourceConfig.returnTo.includes('?') ? '&' : '?'}saved=1`);
  } catch (error) {
    if (error instanceof TypeError) {
      await writeAuditLog({
        actor: req.session.admin,
        action: `${resource}.content_save_failed`,
        resource,
        result: 'failure',
        details: { reason: String(error.message).slice(0, 240) }
      }).catch(() => undefined);
      return res.status(400).type('text').send(error.message);
    }
    return next(error);
  }
});

router.post('/content/batch-save', async (req, res, next) => {
  try {
    const payload = parsePayload(req.body.payload, 'projekty i partnerzy');
    const saved = await saveContentBatch(payload);
    await writeAuditLog({
      actor: req.session.admin,
      action: 'projects.partners_content_saved',
      resource: 'projects-and-partners',
      result: 'success',
      details: {
        projects: Array.isArray(saved.data.projects) ? saved.data.projects.length : null,
        partners: Array.isArray(saved.data.partners) ? saved.data.partners.length : null,
        uploadedFiles: saved.uploadedFiles,
        uploadedBytes: saved.uploadedBytes
      }
    });
    return res.redirect('/admin/project-editor.html?tab=partners&saved=1');
  } catch (error) {
    if (error instanceof TypeError) return res.status(400).type('text').send(error.message);
    return next(error);
  }
});

// The whole admin directory is served only after the requireAdmin middleware.
router.use(express.static(ADMIN_DIR, {
  index: 'index.html',
  dotfiles: 'deny',
  fallthrough: true,
  setHeaders: (res) => res.setHeader('Cache-Control', 'no-store')
}));

export default router;
