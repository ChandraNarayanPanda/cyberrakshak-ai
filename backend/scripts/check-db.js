// Read-only check of the MongoDB database used by backend/.env (or the hosting environment):
//  - the database name is "cyberrakshak"
//  - auto-delete (TTL) and unique indexes exist
//  - the database user has only the access it needs
// It changes nothing and never prints the connection string, user name or password.
//
//   node scripts/check-db.js
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const mongoose = require('mongoose');

const EXPECTED = [
  { collection: 'users', key: 'email', unique: true, why: 'one account per email' },
  { collection: 'analyses', key: 'expiresAt', ttl: 0, why: 'saved results auto-delete' },
  { collection: 'analyses', key: 'userId', why: 'fast "My Reports"' },
  { collection: 'feedbacks', key: 'expiresAt', ttl: 0, why: 'feedback auto-deletes after 180 days' },
  { collection: 'feedbacks', key: 'analysisId', unique: true, why: 'one feedback per result' },
  { collection: 'authtokens', key: 'expiresAt', ttl: 0, why: 'email links auto-delete' },
  { collection: 'authtokens', key: 'tokenHash', unique: true, why: 'each link code is unique' },
  { collection: 'communityreports', key: 'indicatorHash', unique: true, why: 'one report per indicator' },
];

const TOO_POWERFUL = new Set(['root', 'atlasAdmin', 'readWriteAnyDatabase', 'dbAdminAnyDatabase', 'userAdminAnyDatabase', 'clusterAdmin', 'dbOwner', 'userAdmin']);

let failures = 0;
const out = (ok, text) => {
  if (!ok) failures += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${text}`);
};

async function main() {
  if (!process.env.MONGODB_URI) {
    console.error('MONGODB_URI is missing in backend/.env');
    process.exit(1);
  }
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
  const db = mongoose.connection.db;

  out(db.databaseName === 'cyberrakshak', `database name is "cyberrakshak" (found "${db.databaseName}")`);

  const existing = new Set((await db.listCollections({}, { nameOnly: true }).toArray()).map((c) => c.name));
  for (const e of EXPECTED) {
    if (!existing.has(e.collection)) {
      console.log(`SKIP  ${e.collection}.${e.key}: collection not created yet (the backend creates it and its indexes when first used)`);
      continue;
    }
    const indexes = await db.collection(e.collection).indexes();
    const idx = indexes.find((i) => Object.keys(i.key).length === 1 && i.key[e.key] !== undefined);
    let ok = !!idx;
    if (ok && e.unique) ok = idx.unique === true;
    if (ok && e.ttl !== undefined) ok = idx.expireAfterSeconds === e.ttl;
    const kind = e.ttl !== undefined ? 'TTL (auto-delete)' : e.unique ? 'unique' : 'index';
    out(ok, `${e.collection}.${e.key} ${kind}: ${e.why}${idx ? '' : ' (MISSING)'}`);
  }

  // Which roles does this connection have?
  try {
    const status = await db.command({ connectionStatus: 1 });
    const roles = (status.authInfo && status.authInfo.authenticatedUserRoles) || [];
    const shown = roles.map((r) => `${r.role}@${r.db}`).join(', ') || '(none reported)';
    const tooMuch = roles.filter((r) => TOO_POWERFUL.has(r.role) || (r.role === 'readWrite' && r.db !== 'cyberrakshak' && r.db !== 'admin'));
    const ideal = roles.length > 0 && roles.every((r) => r.role === 'readWrite' && r.db === 'cyberrakshak');
    if (ideal) out(true, `database user roles: ${shown} (least privilege)`);
    else if (tooMuch.length) out(false, `database user roles: ${shown}. For production, use a user with only readWrite on cyberrakshak.`);
    else console.log(`WARN  database user roles: ${shown}. For production, use a user with only readWrite on cyberrakshak.`);
  } catch {
    console.log('SKIP  could not read the database user\'s roles');
  }

  await mongoose.disconnect();
  console.log(failures ? `\n${failures} problem(s) found.` : '\nAll database checks passed.');
  process.exit(failures ? 1 : 0);
}

main().catch(async (err) => {
  console.error('Database check failed:', err.message.replace(/mongodb(\+srv)?:\/\/[^\s]+/g, '[connection string hidden]'));
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
