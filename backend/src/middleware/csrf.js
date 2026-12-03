const { COOKIE } = require('./auth');

const SAFE = new Set(['GET', 'HEAD', 'OPTIONS']);

function allowedOrigins() {
  return (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

function originOf(value) {
  try {
    return new URL(value).origin;
  } catch {
    return null;
  }
}

// If a request changes data AND carries our login cookie, it must come from our own website.
// Requests without the cookie have no login to abuse, so they pass.
function csrfOriginCheck(req, res, next) {
  if (SAFE.has(req.method)) return next();
  if (!(req.cookies && req.cookies[COOKIE])) return next();

  const header = req.get('origin') || req.get('referer') || '';
  const origin = originOf(header);
  if (origin && allowedOrigins().includes(origin)) return next();

  return res.status(403).json({ error: 'This request was blocked for your safety (it did not come from our website).' });
}

module.exports = { csrfOriginCheck, allowedOrigins };
