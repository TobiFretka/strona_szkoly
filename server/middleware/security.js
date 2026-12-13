import { randomBytes, timingSafeEqual } from 'node:crypto';

export function ensureCsrfToken(req, res, next) {
  if (!req.session.csrfToken) req.session.csrfToken = randomBytes(32).toString('hex');
  res.locals.csrfToken = req.session.csrfToken;
  next();
}

export function requireCsrf(req, res, next) {
  const expected = req.session?.csrfToken;
  const received = req.body?._csrf;

  if (typeof expected !== 'string' || typeof received !== 'string') {
    return res.status(403).send('Żądanie zostało odrzucone (brak tokenu bezpieczeństwa).');
  }

  const expectedBuffer = Buffer.from(expected);
  const receivedBuffer = Buffer.from(received);
  if (expectedBuffer.length !== receivedBuffer.length || !timingSafeEqual(expectedBuffer, receivedBuffer)) {
    return res.status(403).send('Żądanie zostało odrzucone (nieprawidłowy token bezpieczeństwa).');
  }

  return next();
}

export function requireAdmin(req, res, next) {
  if (!req.session?.admin?.id) {
    const returnTo = encodeURIComponent(req.originalUrl || '/admin/');
    return res.redirect(`/admin/login?returnTo=${returnTo}`);
  }
  return next();
}
