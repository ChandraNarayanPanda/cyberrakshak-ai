// Read-only check of the PostgreSQL (Supabase) database used by backend/.env (or the hosting environment):
//  - the connection is encrypted (remote databases)
//  - the tables, unique indexes and expiry indexes exist
//  - row-level security is on, and Supabase's public API roles cannot read the tables
// It changes nothing and never prints the connection string, user name or password.
// (The backend itself creates the tables on start. Start it once before running this.)
//
//   node scripts/check-db.js
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const { Pool } = require('pg');
const { poolConfig, hideSecrets } = require('../src/config/db');

const TABLES = ['users', 'analyses', 'feedback', 'auth_tokens', 'community_reports', 'audit_logs'];

const EXPECTED = [
  { table: 'users', column: 'email', unique: true, why: 'one account per email' },
  { table: 'analyses', column: 'expires_at', why: 'saved results are deleted after the retention period' },
  { table: 'analyses', column: 'user_id', why: 'fast "My Reports"' },
  { table: 'feedback', column: 'expires_at', why: 'feedback is deleted after 180 days' },
  { table: 'feedback', column: 'analysis_id', unique: true, why: 'one feedback per result' },
  { table: 'auth_tokens', column: 'expires_at', why: 'email links are deleted when they expire' },
  { table: 'auth_tokens', column: 'token_hash', unique: true, why: 'each link code is unique' },
  { table: 'community_reports', column: 'indicator_hash', unique: true, why: 'one report per indicator' },
];

let failures = 0;
const out = (ok, text) => {
  if (!ok) failures += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${text}`);
};

async function main() {
  if (!process.env.DATABASE_URL) {
    console.error('DATABASE_URL is missing in backend/.env');
    process.exit(1);
  }
  const config = poolConfig(process.env.DATABASE_URL);
  const remote = config.ssl !== false;
  const pool = new Pool({ ...config, max: 1 });

  try {
    if (remote) {
      const { rows } = await pool.query('SELECT ssl FROM pg_stat_ssl WHERE pid = pg_backend_pid()');
      const encrypted = rows[0] ? rows[0].ssl === true : config.ssl !== false;
      out(encrypted, 'the connection to the database is encrypted (TLS)');
      if (config.ssl && config.ssl.rejectUnauthorized) out(true, 'the database certificate is verified (DATABASE_CA_CERT)');
      else console.log('WARN  the database certificate is not verified. Set DATABASE_CA_CERT to verify it.');
    } else {
      console.log('SKIP  encryption: local database');
    }

    const { rows: found } = await pool.query(
      `SELECT c.relname, c.relrowsecurity FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
        WHERE n.nspname = 'cyberrakshak' AND c.relkind = 'r'`
    );
    const byName = Object.fromEntries(found.map((r) => [r.relname, r]));
    for (const t of TABLES) {
      if (!byName[t]) out(false, `table cyberrakshak.${t} exists (MISSING: start the backend once to create it)`);
      else out(byName[t].relrowsecurity === true, `cyberrakshak.${t}: row-level security is on`);
    }

    const { rows: indexes } = await pool.query(
      `SELECT t.relname AS table, a.attname AS column, i.indisunique AS unique
         FROM pg_index i
         JOIN pg_class t ON t.oid = i.indrelid
         JOIN pg_namespace n ON n.oid = t.relnamespace
         JOIN pg_attribute a ON a.attrelid = t.oid AND a.attnum = i.indkey[0]
        WHERE n.nspname = 'cyberrakshak'`
    );
    for (const e of EXPECTED) {
      if (!byName[e.table]) continue;
      const idx = indexes.filter((i) => i.table === e.table && i.column === e.column);
      const ok = idx.length > 0 && (!e.unique || idx.some((i) => i.unique));
      out(ok, `${e.table}.${e.column} ${e.unique ? 'unique index' : 'index'}: ${e.why}${idx.length ? '' : ' (MISSING)'}`);
    }

    // On Supabase, the public API roles must have no access to the private schema.
    const { rows: apiRoles } = await pool.query(`SELECT rolname FROM pg_roles WHERE rolname IN ('anon', 'authenticated')`);
    if (!apiRoles.length) {
      console.log('SKIP  API roles: not a Supabase database');
    } else {
      for (const { rolname } of apiRoles) {
        const { rows: [r] } = await pool.query(`SELECT has_schema_privilege($1, 'cyberrakshak', 'USAGE') AS usage`, [rolname]);
        out(r.usage === false, `Supabase role "${rolname}" cannot use the cyberrakshak schema`);
      }
    }
  } finally {
    await pool.end();
  }

  console.log(failures ? `\n${failures} problem(s) found.` : '\nAll database checks passed.');
  process.exit(failures ? 1 : 0);
}

main().catch((err) => {
  console.error('Database check failed:', hideSecrets(err.message));
  process.exit(1);
});
