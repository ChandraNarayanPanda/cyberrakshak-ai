require('./helpers');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const { validateEnv, trustProxySetting } = require('../src/config/env');

const k = (c) => c.repeat(40);
const GOOD_PROD = {
  NODE_ENV: 'production',
  JWT_SECRET: k('a'),
  COMMUNITY_HASH_KEY: k('b'),
  AI_INTERNAL_KEY: k('c'),
  DATABASE_URL: 'postgresql://postgres.abcdefgh:test-password@aws-0-ap-south-1.pooler.supabase.com:5432/postgres',
  DATABASE_CA_CERT: '-----BEGIN CERTIFICATE-----\\nMIIB\\n-----END CERTIFICATE-----',
  CLIENT_ORIGIN: 'https://cyberrakshak.vercel.app',
  AI_SERVICE_URL: 'https://cyberrakshak-ai.onrender.com',
  SMTP_HOST: 'smtp.provider.test',
  SMTP_USER: 'apikey',
  SMTP_PASS: 'test-smtp-password',
  MAIL_FROM: 'CyberRakshak <no-reply@cyberrakshak.test>',
};
const without = (key) => { const e = { ...GOOD_PROD }; delete e[key]; return e; };
const errorsOf = (env) => validateEnv(env).errors.join(' | ');

test('a complete production configuration passes', () => {
  assert.deepEqual(validateEnv(GOOD_PROD).errors, []);
});

for (const key of ['JWT_SECRET', 'COMMUNITY_HASH_KEY', 'AI_INTERNAL_KEY', 'CLIENT_ORIGIN', 'DATABASE_URL', 'AI_SERVICE_URL']) {
  test(`production fails without ${key}`, () => {
    assert.match(errorsOf(without(key)), new RegExp(key));
  });
}

test('production fails without email settings', () => {
  assert.match(errorsOf(without('SMTP_PASS')), /SMTP_PASS/);
});

test('short or placeholder secrets are rejected', () => {
  assert.match(errorsOf({ ...GOOD_PROD, JWT_SECRET: 'short' }), /at least 32/);
  assert.match(errorsOf({ ...GOOD_PROD, JWT_SECRET: 'CHANGE_ME_TO_A_LONG_RANDOM_STRING_PLEASE_123' }), /placeholder/);
  assert.match(errorsOf({ ...GOOD_PROD, DATABASE_URL: 'postgresql://postgres.abc:[YOUR-PASSWORD]@aws-0-ap-south-1.pooler.supabase.com:5432/postgres' }), /placeholder/);
});

test('DATABASE_URL must be a PostgreSQL connection string', () => {
  assert.match(errorsOf({ ...GOOD_PROD, DATABASE_URL: 'mongodb+srv://test-user:test-password@cluster0.abcde.mongodb.net/cyberrakshak' }), /postgresql:\/\//);
  assert.match(errorsOf({ ...GOOD_PROD, DATABASE_URL: 'postgresql://postgres:test-password@host:99999/postgres' }), /not a valid connection string/);
  assert.deepEqual(validateEnv({ ...GOOD_PROD, DATABASE_URL: 'postgres://test-user:test-password@db.internal:5432/postgres' }).errors, []);
});

test('production refuses an unencrypted remote database and warns when the certificate is not verified', () => {
  assert.match(errorsOf({ ...GOOD_PROD, DATABASE_URL: `${GOOD_PROD.DATABASE_URL}?sslmode=disable` }), /sslmode=disable/);
  const noCa = { ...GOOD_PROD };
  delete noCa.DATABASE_CA_CERT;
  const r = validateEnv(noCa);
  assert.deepEqual(r.errors, []);
  assert.ok(r.warnings.some((w) => w.includes('DATABASE_CA_CERT')));
});

test('an old MONGODB_URI setting is named in a warning', () => {
  const r = validateEnv({ ...GOOD_PROD, MONGODB_URI: 'mongodb://localhost/cyberrakshak' });
  assert.ok(r.warnings.some((w) => w.includes('MONGODB_URI is no longer used')));
});

test('reusing one secret for two jobs is rejected', () => {
  assert.match(errorsOf({ ...GOOD_PROD, COMMUNITY_HASH_KEY: GOOD_PROD.JWT_SECRET }), /different from JWT_SECRET/);
  assert.match(errorsOf({ ...GOOD_PROD, AI_INTERNAL_KEY: GOOD_PROD.JWT_SECRET }), /different from JWT_SECRET/);
});

test('CLIENT_ORIGIN must be an exact https origin', () => {
  assert.match(errorsOf({ ...GOOD_PROD, CLIENT_ORIGIN: 'http://cyberrakshak.vercel.app' }), /https/);
  assert.match(errorsOf({ ...GOOD_PROD, CLIENT_ORIGIN: 'https://cyberrakshak.vercel.app/' }), /no path or trailing slash/);
  assert.match(errorsOf({ ...GOOD_PROD, CLIENT_ORIGIN: 'https://*.vercel.app' }), /CLIENT_ORIGIN/);
  assert.match(errorsOf({ ...GOOD_PROD, CLIENT_ORIGIN: 'not a url' }), /not a web address/);
  assert.deepEqual(validateEnv({ ...GOOD_PROD, CLIENT_ORIGIN: 'https://a.vercel.app, https://www.cyberrakshak.in' }).errors, []);
});

test('error messages never contain secret values', () => {
  const env = { ...GOOD_PROD, JWT_SECRET: 'test-short-secret', CLIENT_ORIGIN: 'http://leak.example.org' };
  const text = errorsOf(env);
  assert.ok(!text.includes('test-short-secret'));
  assert.ok(!text.includes(GOOD_PROD.SMTP_PASS));
});

test('development only warns about the missing AI key', () => {
  const r = validateEnv({ NODE_ENV: 'development', JWT_SECRET: k('a'), DATABASE_URL: 'postgresql://postgres:postgres@127.0.0.1:5432/postgres' });
  assert.deepEqual(r.errors, []);
  assert.ok(r.warnings.some((w) => w.includes('AI_INTERNAL_KEY')));
});

test('trust proxy: 1 hop in production by default, off in development, never "true"', () => {
  assert.equal(trustProxySetting({ NODE_ENV: 'production' }), 1);
  assert.equal(trustProxySetting({ NODE_ENV: 'development' }), 0);
  assert.equal(trustProxySetting({ NODE_ENV: 'production', TRUST_PROXY: '2' }), 2);
  assert.equal(trustProxySetting({ NODE_ENV: 'production', TRUST_PROXY: 'true' }), null);
  assert.match(errorsOf({ ...GOOD_PROD, TRUST_PROXY: 'true' }), /TRUST_PROXY/);
});

test('the server refuses to start in production with a bad configuration', () => {
  const r = spawnSync(process.execPath, [path.join(__dirname, '..', 'src', 'server.js')], {
    cwd: path.join(__dirname, '..', 'tests'), // no .env here, so only these values are used
    env: { PATH: process.env.PATH, SystemRoot: process.env.SystemRoot, NODE_ENV: 'production', JWT_SECRET: 'short' },
    encoding: 'utf8',
    timeout: 15000,
  });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /startup_aborted/);
  assert.ok(!r.stderr.includes('"short"'));
});

test('login cookie is Secure, HttpOnly and SameSite=Lax in production', () => {
  const code = `
    process.env.NODE_ENV = 'production';
    process.env.JWT_SECRET = '${k('a')}';
    const { setAuthCookie } = require(${JSON.stringify(path.join(__dirname, '..', 'src', 'middleware', 'auth.js'))});
    const res = { cookie: (name, value, opts) => console.log(JSON.stringify({ name, opts })) };
    setAuthCookie(res, { id: 'abc', tokenVersion: 0 });
  `;
  const r = spawnSync(process.execPath, ['-e', code], { encoding: 'utf8', cwd: path.join(__dirname, '..') });
  const out = JSON.parse(r.stdout.trim());
  assert.equal(out.name, 'cr_token');
  assert.equal(out.opts.secure, true);
  assert.equal(out.opts.httpOnly, true);
  assert.equal(out.opts.sameSite, 'lax');
});
