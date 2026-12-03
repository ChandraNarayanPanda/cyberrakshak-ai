const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startApp } = require('./helpers');

let srv;
before(async () => { srv = await startApp(); });
after(async () => { await srv.close(); });

const withCookie = (extra = {}) => ({ Cookie: 'cr_token=anything', ...extra });

test('POST with login cookie and a foreign Origin is blocked', async () => {
  const res = await fetch(`${srv.url}/api/auth/logout`, {
    method: 'POST',
    headers: withCookie({ Origin: 'https://evil.example' }),
  });
  assert.equal(res.status, 403);
});

test('POST with login cookie and no Origin or Referer is blocked', async () => {
  const res = await fetch(`${srv.url}/api/auth/logout`, { method: 'POST', headers: withCookie() });
  assert.equal(res.status, 403);
});

test('a look-alike origin is blocked (exact match only)', async () => {
  for (const origin of ['http://localhost:5173.evil.example', 'http://localhost:51730', 'https://localhost:5173']) {
    const res = await fetch(`${srv.url}/api/auth/logout`, { method: 'POST', headers: withCookie({ Origin: origin }) });
    assert.equal(res.status, 403, origin);
  }
});

test('POST with login cookie from our own site is allowed', async () => {
  const res = await fetch(`${srv.url}/api/auth/logout`, {
    method: 'POST',
    headers: withCookie({ Origin: 'http://localhost:5173' }),
  });
  assert.equal(res.status, 200);
});

test('Referer from our own site is accepted when Origin is missing', async () => {
  const res = await fetch(`${srv.url}/api/auth/logout`, {
    method: 'POST',
    headers: withCookie({ Referer: 'http://localhost:5173/security' }),
  });
  assert.equal(res.status, 200);
});

test('GET requests are never blocked by the CSRF check', async () => {
  const res = await fetch(`${srv.url}/api/health`, { headers: withCookie({ Origin: 'https://evil.example' }) });
  assert.equal(res.status, 200);
});

test('POST without the login cookie passes the CSRF check (nothing to abuse)', async () => {
  const res = await fetch(`${srv.url}/api/auth/logout`, { method: 'POST', headers: { Origin: 'https://evil.example' } });
  assert.equal(res.status, 200);
});
