// End-to-end tests against a real PostgreSQL engine (PGlite, Postgres compiled to WebAssembly,
// served on a local socket). Nothing leaves this computer: no Supabase, AI service or email.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startApp, startFakeAi } = require('./helpers');
const db = require('../src/config/db');
const User = require('../src/models/User');

const ORIGIN = 'http://localhost:5173';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const PASSWORD = 'correct horse battery staple';

let pg;
let pgServer;
let srv;
let ai;

// PGlite accepts any password; the server only listens on 127.0.0.1.
const dbUrl = () => `postgresql://postgres:test-password@${pgServer.getServerConn()}/postgres`;

// The mailer prints emails instead of sending them outside production. Capture them.
const mails = [];
const realLog = console.log;

before(async () => {
  const { PGlite } = await import('@electric-sql/pglite');
  const { PGLiteSocketServer } = await import('@electric-sql/pglite-socket');
  pg = await PGlite.create();
  // PGlite is a single session, so the test uses one connection (transactions must not interleave).
  pgServer = new PGLiteSocketServer({ db: pg, port: 0, host: '127.0.0.1', maxConnections: 1 });
  await pgServer.start();
  process.env.DATABASE_POOL_MAX = '1';
  await db.connectDB(dbUrl());

  ai = await startFakeAi((req, res) => {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      risk_label: 'high_concern',
      categories: ['phishing', 'payment_scam'],
      findings: [{ rule_id: 'credential_request', title: 'Asks for an OTP', category: 'payment_scam', severity: 'high', evidence: ['share OTP'] }],
      engine_version: 'rules-test',
      ml_model: 'not trained yet',
      summary: 'test',
    }));
  });
  srv = await startApp();

  console.log = (...args) => {
    const text = args.join(' ');
    if (text.includes('[DEV MAIL - not sent]')) mails.push(text);
    else realLog(...args);
  };
});

after(async () => {
  console.log = realLog;
  await srv.close();
  await ai.close();
  await db.closeDB();
  await pgServer.stop();
  await pg.close();
});

// ---- helpers ----

// A browser-like client: keeps its login cookie and always sends the site's Origin (CSRF check).
function client() {
  let cookie = '';
  const call = async (method, path, body) => {
    const headers = { Origin: ORIGIN };
    if (cookie) headers.Cookie = cookie;
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    const res = await fetch(`${srv.url}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
    const set = res.headers.get('set-cookie');
    if (set) {
      const m = /cr_token=([^;]*)/.exec(set);
      if (m) cookie = m[1] ? `cr_token=${m[1]}` : '';
    }
    const text = await res.text();
    return { status: res.status, body: text ? JSON.parse(text) : null };
  };
  return {
    get: (p) => call('GET', p),
    post: (p, b) => call('POST', p, b ?? {}),
    patch: (p, b) => call('PATCH', p, b ?? {}),
    del: (p, b) => call('DELETE', p, b),
    get cookie() { return cookie; },
    set cookie(v) { cookie = v; },
  };
}

async function linkToken(email, kind) {
  for (let i = 0; i < 50; i++) {
    const mail = [...mails].reverse().find((m) => m.includes(`To: ${email}`) && m.includes(`/${kind}?token=`));
    if (mail) return /token=([A-Za-z0-9_-]+)/.exec(mail)[1];
    await new Promise((r) => setTimeout(r, 20));
  }
  throw new Error(`no ${kind} email for ${email}`);
}

const rows = async (sql, params) => (await db.query(sql, params)).rows;

const alice = client();
const bob = client();
const admin = client();
const anon = client();
let aliceId;
let bobId;
let reportId;
let firstAnalysis;

// ---- tests (they build on each other, in order) ----

test('the schema is created in the private schema, with row-level security on every table', async () => {
  const t = await rows(
    `SELECT c.relname, c.relrowsecurity FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'cyberrakshak' AND c.relkind = 'r' ORDER BY 1`
  );
  assert.deepEqual(t.map((r) => r.relname), ['analyses', 'audit_logs', 'auth_tokens', 'community_reports', 'feedback', 'users']);
  assert.ok(t.every((r) => r.relrowsecurity === true));
  assert.equal((await rows(`SELECT count(*) AS n FROM pg_tables WHERE schemaname = 'public'`))[0].n, 0);
});

test('running the schema again on start changes nothing (safe to repeat)', async () => {
  await db.closeDB();
  // The test server accepts one connection at a time: give it a moment to free the old one.
  await new Promise((r) => setTimeout(r, 300));
  await db.connectDB(dbUrl());
});

test('health reports the database as connected', async () => {
  const res = await anon.get('/api/health');
  assert.equal(res.body.database, 'connected');
});

test('sign up creates an account with a UUID id; the same email cannot sign up twice', async () => {
  const res = await alice.post('/api/auth/register', { displayName: 'Alice', email: 'Alice@Test.dev', password: PASSWORD });
  assert.equal(res.status, 201);
  assert.match(res.body.user.id, UUID);
  assert.equal(res.body.user.email, 'alice@test.dev');
  assert.equal(res.body.user.emailVerified, false);
  aliceId = res.body.user.id;

  const again = await anon.post('/api/auth/register', { displayName: 'A2', email: 'alice@test.dev', password: PASSWORD });
  assert.equal(again.status, 409);

  const b = await bob.post('/api/auth/register', { displayName: 'Bob', email: 'bob@test.dev', password: PASSWORD });
  bobId = b.body.user.id;
  await admin.post('/api/auth/register', { displayName: 'Mod', email: 'mod@test.dev', password: PASSWORD });
});

test('the email verification link works once', async () => {
  const token = await linkToken('alice@test.dev', 'verify-email');
  assert.equal((await anon.post('/api/auth/verify-email', { token })).status, 200);
  assert.equal((await anon.post('/api/auth/verify-email', { token })).status, 400);
  assert.equal((await alice.get('/api/auth/me')).body.user.emailVerified, true);
  // Only a hash of the link code is stored.
  assert.equal((await rows(`SELECT count(*) AS n FROM cyberrakshak.auth_tokens WHERE token_hash = $1`, [token]))[0].n, 0);
});

test('a check by a logged-in user is saved with their retention period', async () => {
  const res = await alice.post('/api/analyses', { text: 'Your account is blocked, share OTP now' });
  assert.equal(res.status, 200);
  assert.equal(res.body.saved, true);
  assert.match(res.body.id, UUID);
  firstAnalysis = res.body.id;
  const [row] = await rows(`SELECT user_id, findings, categories, expires_at FROM cyberrakshak.analyses WHERE id = $1`, [firstAnalysis]);
  assert.equal(row.user_id, aliceId);
  assert.deepEqual(row.categories, ['phishing', 'payment_scam']);
  assert.equal(row.findings[0].ruleId, 'credential_request');
  const days = (row.expires_at - Date.now()) / 86400000;
  assert.ok(days > 29.9 && days <= 30);
});

test('an anonymous check is saved without a user', async () => {
  const res = await anon.post('/api/analyses', { text: 'hello there' });
  assert.equal(res.body.saved, true);
  const [row] = await rows(`SELECT user_id FROM cyberrakshak.analyses WHERE id = $1`, [res.body.id]);
  assert.equal(row.user_id, null);
});

test('"My Reports" and the dashboard summary show only my results', async () => {
  const mine = await alice.get('/api/analyses/mine');
  assert.equal(mine.body.reports.length, 1);
  assert.deepEqual(mine.body.reports[0].findings, [{ title: 'Asks for an OTP', severity: 'high' }]);

  const s = (await alice.get('/api/me/summary')).body;
  assert.equal(s.total, 1);
  assert.equal(s.last7Days, 1);
  assert.deepEqual(s.byRisk, { high_concern: 1 });
  assert.deepEqual(s.byType, { text: 1 });
  assert.deepEqual(s.byCategory, [{ name: 'payment_scam', count: 1 }, { name: 'phishing', count: 1 }]);
  assert.equal(s.daily.length, 14);
  assert.equal(s.daily[13].count, 1);
  assert.equal(s.recent.length, 1);

  assert.equal((await bob.get('/api/analyses/mine')).body.reports.length, 0);
});

test('feedback: one per result, only the owner, bad ids refused', async () => {
  const url = `/api/analyses/${firstAnalysis}/feedback`;
  assert.equal((await alice.post(url, { rating: 'helpful', note: 'call 9876543210' })).status, 200);
  assert.equal((await alice.post(url, { rating: 'too_cautious' })).status, 200);
  const fb = await rows(`SELECT rating, note FROM cyberrakshak.feedback WHERE analysis_id = $1`, [firstAnalysis]);
  assert.equal(fb.length, 1);
  assert.equal(fb[0].rating, 'too_cautious');

  assert.equal((await bob.post(url, { rating: 'helpful' })).status, 403);
  assert.equal((await anon.post('/api/analyses/not-an-id/feedback', { rating: 'helpful' })).status, 400);
  assert.equal((await anon.post('/api/analyses/00000000-0000-4000-8000-000000000000/feedback', { rating: 'helpful' })).status, 404);
});

test('privacy settings: saving can be switched off, and retention changed', async () => {
  const off = await alice.patch('/api/me/preferences', { saveReports: false });
  assert.deepEqual(off.body.preferences, { retentionDays: 30, saveReports: false });
  assert.equal((await alice.post('/api/analyses', { text: 'not saved' })).body.saved, false);

  await alice.patch('/api/me/preferences', { saveReports: true, retentionDays: 7 });
  const res = await alice.post('/api/analyses', { text: 'saved for a week' });
  const [row] = await rows(`SELECT expires_at FROM cyberrakshak.analyses WHERE id = $1`, [res.body.id]);
  const days = (row.expires_at - Date.now()) / 86400000;
  assert.ok(days > 6.9 && days <= 7);
  assert.equal((await alice.patch('/api/me/preferences', { retentionDays: 5 })).status, 400);
});

test('community: only verified users report; a second reporter is counted once', async () => {
  const body = { consent: true, category: 'phishing_link', type: 'url', value: 'http://sbi-kyc-update.xyz/login', description: 'fake bank page' };
  assert.equal((await bob.post('/api/community/reports', body)).status, 403); // not verified yet

  const res = await alice.post('/api/community/reports', body);
  assert.equal(res.status, 201);

  await User.update(bobId, { emailVerified: true });
  assert.equal((await bob.post('/api/community/reports', body)).status, 200);
  assert.equal((await bob.post('/api/community/reports', body)).status, 409);

  const [r] = await rows(`SELECT id, reporters, report_count, status, created_by FROM cyberrakshak.community_reports`);
  reportId = r.id;
  assert.equal(r.report_count, 2);
  assert.deepEqual([...r.reporters].sort(), [aliceId, bobId].sort());
  assert.equal(r.created_by, aliceId);
  assert.equal(r.status, 'pending');

  // Not public before approval.
  const look = await anon.post('/api/community/lookup', { type: 'url', value: 'http://sbi-kyc-update.xyz/login' });
  assert.deepEqual(look.body, { matched: false, reportCount: 0 });
  assert.equal((await alice.get('/api/community/mine')).body.items.length, 1);
});

test('phone numbers are stored only as a keyed hash', async () => {
  await alice.post('/api/community/reports', { consent: true, category: 'scam_number', type: 'phone', value: '+91 98765 43210' });
  const [r] = await rows(`SELECT indicator_value, display, indicator_hash FROM cyberrakshak.community_reports WHERE indicator_type = 'phone'`);
  assert.equal(r.indicator_value, null);
  assert.ok(!r.display.includes('98765 43210'));
  assert.ok(!r.indicator_hash.includes('9876543210'));
});

test('admin: only admins; approve, then the report is public and listed', async () => {
  assert.equal((await alice.get('/api/admin/stats')).status, 403);
  const mod = await User.findByEmail('mod@test.dev');
  await User.update(mod.id, { role: 'admin' });

  const queue = await admin.get('/api/admin/queue?view=pending');
  assert.equal(queue.body.items.length, 2);

  const ok = await admin.post(`/api/admin/reports/${reportId}/moderate`, { action: 'approve', note: 'confirmed' });
  assert.deepEqual(ok.body, { ok: true, status: 'approved' });
  assert.equal((await admin.post(`/api/admin/reports/${reportId}/moderate`, { action: 'approve' })).status, 409);
  assert.equal((await admin.post(`/api/admin/reports/${reportId}/moderate`, { action: 'explode' })).status, 400);
  assert.equal((await admin.post('/api/admin/reports/bad-id/moderate', { action: 'approve' })).status, 400);

  const look = await anon.post('/api/community/lookup', { type: 'url', value: 'sbi-kyc-update.xyz/login' });
  assert.deepEqual(look.body, { matched: true, reportCount: 2 });
  const pub = await anon.get('/api/community/recent');
  assert.equal(pub.body.items.length, 1);
  assert.equal(pub.body.items[0].reportCount, 2);
  assert.equal(pub.body.hasMore, false);

  const audit = await admin.get('/api/admin/audit');
  assert.equal(audit.body.items[0].admin, 'Mod');
  assert.equal(audit.body.items[0].action, 'approve');

  const stats = (await admin.get('/api/admin/stats')).body;
  assert.equal(stats.users, 3);
  assert.equal(stats.analyses, 3);
  assert.deepEqual(stats.reports, { approved: 1, pending: 1 });
  assert.deepEqual(stats.feedback, { too_cautious: 1 });
  assert.deepEqual(stats.feedbackMistakes, [{ inputType: 'text', rating: 'too_cautious', count: 1 }]);
});

test('disputes: one per user, shown to moderators without the sender, and dismissible', async () => {
  const url = `/api/community/reports/${reportId}/dispute`;
  assert.equal((await bob.post(url, { reason: 'This is my real business site' })).status, 200);
  assert.equal((await bob.post(url, { reason: 'again please' })).status, 409);

  const q = await admin.get('/api/admin/queue?view=disputed');
  assert.equal(q.body.items.length, 1);
  assert.deepEqual(Object.keys(q.body.items[0].disputes[0]).sort(), ['createdAt', 'reason']);
  assert.equal((await admin.get('/api/admin/stats')).body.disputed, 1);

  const d = await admin.post(`/api/admin/reports/${reportId}/moderate`, { action: 'dismiss_disputes' });
  assert.deepEqual(d.body, { ok: true, status: 'approved' });
  assert.equal((await admin.post(`/api/admin/reports/${reportId}/moderate`, { action: 'dismiss_disputes' })).status, 409);

  assert.equal((await bob.post(url, { reason: 'second request' })).status, 200);
});

test('data export contains my results, feedback and community reports', async () => {
  const e = (await alice.get('/api/me/export')).body;
  assert.equal(e.account.email, 'alice@test.dev');
  assert.equal(e.reports.length, 2);
  assert.equal(e.feedback.length, 1);
  assert.equal(e.feedback[0].analysisId, firstAnalysis);
  assert.equal(e.communityReports.length, 2);
  assert.equal(e.reports.find((r) => r.id === firstAnalysis).findings[0].ruleId, 'credential_request');
});

test('expired results are never shown, and the cleanup deletes them', async () => {
  await db.query(
    `INSERT INTO cyberrakshak.analyses (user_id, input_type, risk_label, expires_at) VALUES ($1, 'url', 'low_concern', now() - interval '1 minute')`,
    [aliceId]
  );
  assert.equal((await alice.get('/api/analyses/mine')).body.reports.length, 2);
  assert.equal((await alice.get('/api/me/summary')).body.total, 2);
  await db.cleanupExpired();
  assert.equal((await rows(`SELECT count(*) AS n FROM cyberrakshak.analyses WHERE expires_at <= now()`))[0].n, 0);
});

test('deleting one of my results also deletes its feedback; others cannot delete it', async () => {
  assert.equal((await bob.del(`/api/analyses/${firstAnalysis}`)).status, 404);
  assert.equal((await alice.del('/api/analyses/xyz')).status, 400);
  assert.equal((await alice.del(`/api/analyses/${firstAnalysis}`)).status, 200);
  assert.equal((await rows(`SELECT count(*) AS n FROM cyberrakshak.feedback WHERE analysis_id = $1`, [firstAnalysis]))[0].n, 0);
  assert.equal((await alice.get('/api/analyses/mine')).body.reports.length, 1);
});

test('"delete all my results" removes them', async () => {
  const res = await alice.del('/api/me/reports');
  assert.deepEqual(res.body, { ok: true, deleted: 1 });
  assert.equal((await alice.get('/api/me/summary')).body.total, 0);
});

test('8 wrong passwords lock the account for 15 minutes, even for the right password', async () => {
  const c = client();
  for (let i = 0; i < 8; i++) {
    assert.equal((await c.post('/api/auth/login', { email: 'bob@test.dev', password: 'wrong password here' })).status, 401);
  }
  const [row] = await rows(`SELECT failed_logins, lock_until FROM cyberrakshak.users WHERE id = $1`, [bobId]);
  assert.equal(row.failed_logins, 0);
  assert.ok(row.lock_until > new Date(Date.now() + 14 * 60000));
  assert.equal((await c.post('/api/auth/login', { email: 'bob@test.dev', password: PASSWORD })).status, 401);

  await User.update(bobId, { lockUntil: null });
  const ok = await c.post('/api/auth/login', { email: 'bob@test.dev', password: PASSWORD });
  assert.equal(ok.status, 200);
});

test('password reset: the link works, and every old session is signed out', async () => {
  const oldCookie = alice.cookie;
  assert.equal((await anon.post('/api/auth/forgot-password', { email: 'alice@test.dev' })).status, 200);
  assert.equal((await anon.post('/api/auth/forgot-password', { email: 'nobody@test.dev' })).status, 200);
  const token = await linkToken('alice@test.dev', 'reset-password');

  const NEW = 'a brand new long passphrase';
  assert.equal((await anon.post('/api/auth/reset-password', { token, password: NEW })).status, 200);
  assert.equal((await anon.post('/api/auth/reset-password', { token, password: NEW })).status, 400);

  alice.cookie = oldCookie;
  assert.equal((await alice.get('/api/auth/me')).body.user, null);
  assert.equal((await alice.post('/api/auth/login', { email: 'alice@test.dev', password: PASSWORD })).status, 401);
  assert.equal((await alice.post('/api/auth/login', { email: 'alice@test.dev', password: NEW })).status, 200);
});

test('change password keeps this device signed in; "log out everywhere" signs it out', async () => {
  const res = await alice.post('/api/auth/change-password', { currentPassword: 'a brand new long passphrase', newPassword: PASSWORD });
  assert.equal(res.status, 200);
  assert.equal((await alice.get('/api/auth/me')).body.user.email, 'alice@test.dev');

  const saved = alice.cookie;
  assert.equal((await alice.post('/api/auth/logout-all')).status, 200);
  alice.cookie = saved;
  assert.equal((await alice.get('/api/auth/me')).body.user, null);
});

test('deleting an account removes the user everywhere, but keeps approved community reports', async () => {
  assert.equal((await bob.del('/api/me', { password: 'wrong' })).status, 401);
  bob.cookie = '';
  await bob.post('/api/auth/login', { email: 'bob@test.dev', password: PASSWORD });
  await bob.post('/api/analyses', { text: 'bob check' });
  assert.equal((await bob.del('/api/me', { password: PASSWORD })).status, 200);

  assert.equal(await User.findById(bobId), null);
  assert.equal((await rows(`SELECT count(*) AS n FROM cyberrakshak.analyses WHERE user_id = $1`, [bobId]))[0].n, 0);
  const [r] = await rows(`SELECT reporters, disputes, report_count FROM cyberrakshak.community_reports WHERE id = $1`, [reportId]);
  assert.deepEqual(r.reporters, [aliceId]);
  assert.deepEqual(r.disputes, []);
  assert.equal(r.report_count, 2); // the count of past reports stays
  assert.equal((await bob.get('/api/auth/me')).body.user, null);
});

test('the audit log keeps its entries after the admin account is deleted', async () => {
  const mod = await User.findByEmail('mod@test.dev');
  await db.query(`DELETE FROM cyberrakshak.users WHERE id = $1`, [mod.id]);
  const audit = (await anon.get('/api/admin/audit'));
  assert.equal(audit.status, 401);
  const [row] = await rows(`SELECT admin_id FROM cyberrakshak.audit_logs ORDER BY created_at LIMIT 1`);
  assert.equal(row.admin_id, null);
});
