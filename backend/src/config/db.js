// PostgreSQL connection (Supabase in production, any Postgres in development).
const fs = require('fs');
const path = require('path');
const { Pool, types } = require('pg');
const logger = require('../utils/logger');

// Table names, always schema-qualified (see src/db/schema.sql for why the schema is private).
const T = {
  users: 'cyberrakshak.users',
  analyses: 'cyberrakshak.analyses',
  feedback: 'cyberrakshak.feedback',
  authTokens: 'cyberrakshak.auth_tokens',
  reports: 'cyberrakshak.community_reports',
  audit: 'cyberrakshak.audit_logs',
};

// COUNT(*) is a bigint, which pg returns as a string. Every count here is small: read it as a number.
types.setTypeParser(20, (v) => parseInt(v, 10));

const SCHEMA_SQL = path.join(__dirname, '..', 'db', 'schema.sql');
const CLEANUP_EVERY_MS = 60 * 60 * 1000;
const HEALTH_CACHE_MS = 10 * 1000;

let pool = null;
let cleanupTimer = null;
let health = { at: 0, value: 'disconnected' };

// Never let a connection string (with its password) reach a log line.
const hideSecrets = (message) => String(message || '').replace(/postgres(ql)?:\/\/\S+/gi, '[connection string hidden]');

function isLocalHost(hostname) {
  return ['localhost', '127.0.0.1', '::1', '[::1]'].includes(hostname);
}

// Builds the pool settings. TLS is always on for a remote database. If DATABASE_CA_CERT holds
// the provider's CA certificate (Supabase: Database Settings > SSL Configuration), the server
// certificate is verified too.
function poolConfig(raw) {
  const url = new URL(raw);
  const mode = (url.searchParams.get('sslmode') || '').toLowerCase();
  // These are applied below instead; left in the URL they would override the "ssl" option.
  for (const key of ['sslmode', 'sslcert', 'sslkey', 'sslrootcert', 'uselibpqcompat']) url.searchParams.delete(key);

  let ssl = false;
  if (!isLocalHost(url.hostname) && mode !== 'disable') {
    const ca = (process.env.DATABASE_CA_CERT || '').replace(/\\n/g, '\n').trim();
    ssl = ca ? { ca, rejectUnauthorized: true } : { rejectUnauthorized: false };
  }

  return {
    connectionString: url.toString(),
    ssl,
    max: Number(process.env.DATABASE_POOL_MAX) || 5,
    connectionTimeoutMillis: 10000,
    idleTimeoutMillis: 30000,
    application_name: 'cyberrakshak-backend',
  };
}

async function migrate() {
  const sql = fs.readFileSync(SCHEMA_SQL, 'utf8');
  const client = await pool.connect();
  try {
    await client.query(sql);
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

// Postgres has no automatic expiry like MongoDB's TTL indexes, so expired rows are deleted
// here: once at start and then every hour. Reads also skip expired rows, so nothing expired
// is ever shown, even if the server slept through a cleanup.
async function cleanupExpired() {
  if (!pool) return;
  try {
    const a = await pool.query(`DELETE FROM ${T.analyses} WHERE expires_at <= now()`);
    const f = await pool.query(`DELETE FROM ${T.feedback} WHERE expires_at <= now()`);
    const t = await pool.query(`DELETE FROM ${T.authTokens} WHERE expires_at <= now()`);
    if (a.rowCount || f.rowCount || t.rowCount) {
      logger.info('expired_rows_deleted', { analyses: a.rowCount, feedback: f.rowCount, authTokens: t.rowCount });
    }
  } catch (err) {
    logger.error('cleanup_failed', { message: hideSecrets(err.message) });
  }
}

// Opens the pool, creates or updates the tables, and starts the hourly cleanup.
// Throws if the database cannot be reached.
async function connectDB(uri = process.env.DATABASE_URL, { cleanup = true } = {}) {
  if (!uri) throw new Error('DATABASE_URL is missing.');
  if (pool) return;
  pool = new Pool(poolConfig(uri));
  pool.on('error', (err) => logger.error('database_pool_error', { message: hideSecrets(err.message) }));
  try {
    await migrate();
  } catch (err) {
    await pool.end().catch(() => {});
    pool = null;
    throw new Error(hideSecrets(err.message));
  }
  health = { at: 0, value: 'disconnected' };
  if (cleanup) {
    await cleanupExpired();
    cleanupTimer = setInterval(cleanupExpired, CLEANUP_EVERY_MS);
    cleanupTimer.unref();
  }
}

async function closeDB() {
  if (cleanupTimer) clearInterval(cleanupTimer);
  cleanupTimer = null;
  const p = pool;
  pool = null;
  health = { at: 0, value: 'disconnected' };
  if (p) await p.end();
}

// Fails at once (instead of waiting) when there is no database, so callers can degrade.
async function query(text, params) {
  if (!pool) throw new Error('The database is not connected.');
  return pool.query(text, params);
}

// Runs fn(client) inside one transaction.
async function tx(fn) {
  if (!pool) throw new Error('The database is not connected.');
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

// "connected" or "disconnected", cached for a few seconds so health checks stay cheap.
async function dbHealth() {
  if (!pool) return 'disconnected';
  if (Date.now() - health.at < HEALTH_CACHE_MS) return health.value;
  let value = 'disconnected';
  let timer;
  try {
    await Promise.race([
      pool.query('SELECT 1'),
      new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('timeout')), 3000); }),
    ]);
    value = 'connected';
  } catch {
    value = 'disconnected';
  } finally {
    clearTimeout(timer);
  }
  health = { at: Date.now(), value };
  return value;
}

// Postgres error code for a unique constraint violation (MongoDB used 11000).
const isUniqueViolation = (err) => !!err && err.code === '23505';

module.exports = { T, connectDB, closeDB, query, tx, dbHealth, cleanupExpired, isUniqueViolation, hideSecrets, poolConfig };
