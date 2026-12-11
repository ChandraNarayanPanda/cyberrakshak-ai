// Checks the environment before the server starts.
// Messages name the variable only. They never print a value.

const PLACEHOLDER = /CHANGE_ME|YOUR[_-]|PASTE_|<[^>]*>|example\.com/i;
const MIN_SECRET = 32;

function isProd(env) {
  return env.NODE_ENV === 'production';
}

function secretProblem(name, value) {
  if (!value) return `${name} is missing.`;
  if (PLACEHOLDER.test(value)) return `${name} still has the example placeholder value.`;
  if (value.length < MIN_SECRET) return `${name} must be at least ${MIN_SECRET} characters long.`;
  return null;
}

function databaseUrlProblem(value) {
  if (!value) return 'DATABASE_URL is missing (the PostgreSQL / Supabase connection string).';
  if (!/^postgres(ql)?:\/\//.test(value)) return 'DATABASE_URL must start with postgresql:// or postgres://.';
  if (PLACEHOLDER.test(value)) return 'DATABASE_URL still has the example placeholder value.';
  try {
    new URL(value);
  } catch {
    return 'DATABASE_URL is not a valid connection string. If the password has special characters (@ : / # ? %), URL-encode them.';
  }
  return null;
}

function isLocalDb(value) {
  try {
    return ['localhost', '127.0.0.1', '::1', '[::1]'].includes(new URL(value).hostname);
  } catch {
    return false;
  }
}

function origins(value) {
  return String(value || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

function validateEnv(env = process.env) {
  const errors = [];
  const warnings = [];
  const prod = isProd(env);

  const jwt = secretProblem('JWT_SECRET', env.JWT_SECRET);
  if (jwt) errors.push(jwt);

  const db = databaseUrlProblem(env.DATABASE_URL);
  if (db) errors.push(db);
  if (env.MONGODB_URI) {
    warnings.push('MONGODB_URI is no longer used: the backend now uses PostgreSQL (Supabase). Set DATABASE_URL instead and remove MONGODB_URI.');
  }

  if (!prod) {
    if (secretProblem('AI_INTERNAL_KEY', env.AI_INTERNAL_KEY)) {
      warnings.push('AI_INTERNAL_KEY is not set (development). Set the same value in backend/.env and ai-service/.env.');
    }
    if (!env.COMMUNITY_HASH_KEY) warnings.push('COMMUNITY_HASH_KEY is not set (development). JWT_SECRET is used instead.');
    return { errors, warnings };
  }

  // ---- production only ----
  const ai = secretProblem('AI_INTERNAL_KEY', env.AI_INTERNAL_KEY);
  if (ai) errors.push(ai);

  const hash = secretProblem('COMMUNITY_HASH_KEY', env.COMMUNITY_HASH_KEY);
  if (hash) errors.push(hash);
  else if (env.COMMUNITY_HASH_KEY === env.JWT_SECRET) errors.push('COMMUNITY_HASH_KEY must be different from JWT_SECRET.');
  if (env.AI_INTERNAL_KEY && env.AI_INTERNAL_KEY === env.JWT_SECRET) errors.push('AI_INTERNAL_KEY must be different from JWT_SECRET.');

  const list = origins(env.CLIENT_ORIGIN);
  if (list.length === 0) errors.push('CLIENT_ORIGIN is missing (the exact website address, for example https://your-site.vercel.app).');
  for (const o of list) {
    let u = null;
    try {
      u = new URL(o);
    } catch {
      errors.push('CLIENT_ORIGIN contains something that is not a web address.');
      continue;
    }
    if (o.includes('*')) errors.push('CLIENT_ORIGIN must not contain "*".');
    else if (u.protocol !== 'https:') errors.push('CLIENT_ORIGIN must use https:// in production.');
    else if (u.origin !== o) errors.push('CLIENT_ORIGIN must be only scheme and host, with no path or trailing slash (for example https://your-site.vercel.app).');
  }

  if (!env.AI_SERVICE_URL) errors.push('AI_SERVICE_URL is missing.');
  else if (!/^https?:\/\//.test(env.AI_SERVICE_URL)) errors.push('AI_SERVICE_URL must start with https:// (or http:// on a private network).');
  else if (env.AI_SERVICE_URL.startsWith('http://') && !/\.internal(:\d+)?(\/|$)|^http:\/\/[a-z0-9-]+(:\d+)?(\/|$)/i.test(env.AI_SERVICE_URL)) {
    warnings.push('AI_SERVICE_URL uses http:// on a public address. Use https:// unless it is a private network address.');
  }

  if (env.DATABASE_URL && !isLocalDb(env.DATABASE_URL)) {
    if (/[?&]sslmode=disable(&|$)/i.test(env.DATABASE_URL)) errors.push('DATABASE_URL must not use sslmode=disable in production: the database connection must be encrypted.');
    if (!env.DATABASE_CA_CERT) warnings.push('DATABASE_CA_CERT is not set: the database connection is encrypted, but the server certificate is not verified. Paste your provider\'s CA certificate (Supabase: Database Settings > SSL Configuration) to verify it.');
  }

  const smtp = ['SMTP_HOST', 'SMTP_USER', 'SMTP_PASS', 'MAIL_FROM'].filter((k) => !env[k]);
  if (smtp.length) errors.push(`Email is not configured (missing ${smtp.join(', ')}). Verification and reset emails would fail.`);

  if (env.TRUST_PROXY !== undefined && trustProxySetting(env) === null) {
    errors.push('TRUST_PROXY must be a small whole number (the number of proxies in front of the server), for example 1.');
  }

  return { errors, warnings };
}

// How many proxies sit in front of the app. Express uses this to find the real
// client IP (for rate limits) and to know the request came over HTTPS.
// Never "true": that would let anyone fake their IP with a header.
function trustProxySetting(env = process.env) {
  if (env.TRUST_PROXY === undefined || env.TRUST_PROXY === '') return isProd(env) ? 1 : 0;
  if (!/^\d{1,2}$/.test(env.TRUST_PROXY)) return null;
  return Number(env.TRUST_PROXY);
}

module.exports = { validateEnv, trustProxySetting };
