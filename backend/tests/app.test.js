const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startApp } = require('./helpers');

let srv;
before(async () => { srv = await startApp(); });
after(async () => { await srv.close(); });

test('health answers 200 and reports the database state', async () => {
  const res = await fetch(`${srv.url}/api/health`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.status, 'ok');
  assert.equal(body.database, 'disconnected');
});

test('every response has a request ID', async () => {
  const res = await fetch(`${srv.url}/api/health`);
  assert.match(res.headers.get('x-request-id'), /^[0-9a-f-]{36}$/);
});

test('a safe incoming request ID is reused, an unsafe one is replaced', async () => {
  const good = await fetch(`${srv.url}/api/health`, { headers: { 'X-Request-Id': 'abc12345-test' } });
  assert.equal(good.headers.get('x-request-id'), 'abc12345-test');
  const bad = await fetch(`${srv.url}/api/health`, { headers: { 'X-Request-Id': '<script>' } });
  assert.notEqual(bad.headers.get('x-request-id'), '<script>');
});

test('X-Powered-By is hidden and helmet headers are set', async () => {
  const res = await fetch(`${srv.url}/api/health`);
  assert.equal(res.headers.get('x-powered-by'), null);
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
  assert.ok(res.headers.get('content-security-policy'));
});

test('unknown API route answers JSON 404', async () => {
  const res = await fetch(`${srv.url}/api/does-not-exist`);
  assert.equal(res.status, 404);
  assert.deepEqual(await res.json(), { error: 'Not found' });
});

test('broken JSON answers 400 without internal details', async () => {
  const res = await fetch(`${srv.url}/api/analyses`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{"text": ',
  });
  assert.equal(res.status, 400);
  const body = await res.json();
  assert.equal(body.error, 'The request was not valid JSON.');
  assert.ok(body.requestId);
  assert.ok(!JSON.stringify(body).includes('SyntaxError'));
  assert.ok(!JSON.stringify(body).includes('at '));
});

test('a body over 100 kB is rejected with 413', async () => {
  const res = await fetch(`${srv.url}/api/analyses`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: 'a'.repeat(120 * 1024) }),
  });
  assert.equal(res.status, 413);
});

test('CORS allows only the configured site', async () => {
  const ok = await fetch(`${srv.url}/api/health`, { headers: { Origin: 'http://localhost:5173' } });
  assert.equal(ok.headers.get('access-control-allow-origin'), 'http://localhost:5173');
  const evil = await fetch(`${srv.url}/api/health`, { headers: { Origin: 'https://evil.example' } });
  assert.notEqual(evil.headers.get('access-control-allow-origin'), 'https://evil.example');
});
