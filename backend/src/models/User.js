const { T, query } = require('../config/db');
const { isId } = require('../utils/ids');

// Database row -> the user object the rest of the backend uses.
function fromRow(r) {
  if (!r) return null;
  return {
    id: r.id,
    displayName: r.display_name,
    email: r.email,
    passwordHash: r.password_hash,
    role: r.role,
    status: r.status,
    emailVerified: r.email_verified,
    tokenVersion: r.token_version,
    failedLogins: r.failed_logins,
    lockUntil: r.lock_until,
    preferences: { retentionDays: r.retention_days, saveReports: r.save_reports },
    createdAt: r.created_at,
  };
}

// Fields that update() may change, and their columns. Anything else is refused.
const COLUMNS = {
  displayName: 'display_name',
  passwordHash: 'password_hash',
  role: 'role',
  status: 'status',
  emailVerified: 'email_verified',
  failedLogins: 'failed_logins',
  lockUntil: 'lock_until',
  retentionDays: 'retention_days',
  saveReports: 'save_reports',
};

async function findById(id) {
  if (!isId(id)) return null;
  const { rows } = await query(`SELECT * FROM ${T.users} WHERE id = $1`, [id]);
  return fromRow(rows[0]);
}

async function findByEmail(email) {
  const { rows } = await query(`SELECT * FROM ${T.users} WHERE email = $1`, [email]);
  return fromRow(rows[0]);
}

async function create({ displayName, email, passwordHash }) {
  const { rows } = await query(
    `INSERT INTO ${T.users} (display_name, email, password_hash) VALUES ($1, $2, $3) RETURNING *`,
    [displayName, email, passwordHash]
  );
  return fromRow(rows[0]);
}

// update(id, { emailVerified: true, ... }) -> the updated user, or null.
// Pass bumpTokenVersion: true to also sign the user out on every device.
async function update(id, fields, { bumpTokenVersion = false } = {}) {
  const keys = Object.keys(fields);
  for (const k of keys) {
    if (!COLUMNS[k]) throw new Error(`User.update: unknown field ${k}`);
  }
  const sets = keys.map((k, i) => `${COLUMNS[k]} = $${i + 2}`);
  if (bumpTokenVersion) sets.push('token_version = token_version + 1');
  if (!sets.length) return findById(id);
  const { rows } = await query(
    `UPDATE ${T.users} SET ${sets.join(', ')} WHERE id = $1 RETURNING *`,
    [id, ...keys.map((k) => fields[k])]
  );
  return fromRow(rows[0]);
}

// Counts a wrong password in one atomic step. At maxFails the account is locked until lockUntil
// and the counter starts again.
async function recordFailedLogin(id, maxFails, lockUntil) {
  await query(
    `UPDATE ${T.users} SET
       failed_logins = CASE WHEN failed_logins + 1 >= $2 THEN 0 ELSE failed_logins + 1 END,
       lock_until    = CASE WHEN failed_logins + 1 >= $2 THEN $3::timestamptz ELSE lock_until END
     WHERE id = $1`,
    [id, maxFails, lockUntil]
  );
}

async function count() {
  const { rows } = await query(`SELECT count(*) AS n FROM ${T.users}`);
  return rows[0].n;
}

module.exports = { findById, findByEmail, create, update, recordFailedLogin, count, fromRow };
