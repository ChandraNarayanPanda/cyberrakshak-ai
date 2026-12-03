const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { startApp, startFakeAi, SAMPLE_RESULT } = require('./helpers');

let srv;
let ai;
let mode = 'ok';

before(async () => {
  ai = await startFakeAi((req, res) => {
    if (mode === 'unauthorized') {
      res.writeHead(401, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ detail: 'Unauthorized.' }));
    }
    if (mode === 'crash') {
      res.writeHead(500);
      return res.end('boom');
    }
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify(SAMPLE_RESULT));
  });
  srv = await startApp();
});

after(async () => {
  await srv.close();
  await ai.close();
});

beforeEach(() => {
  mode = 'ok';
  ai.calls.length = 0;
});

const postText = (text) => fetch(`${srv.url}/api/analyses`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ text }),
});

test('empty text is rejected before calling the AI service', async () => {
  const res = await postText('   ');
  assert.equal(res.status, 400);
  assert.equal(ai.calls.length, 0);
});

test('text over 5000 characters is rejected', async () => {
  const res = await postText('a'.repeat(5001));
  assert.equal(res.status, 400);
  assert.equal(ai.calls.length, 0);
});

test('the backend sends the private shared key to the AI service', async () => {
  const res = await postText('Your KYC is pending, click here');
  assert.equal(res.status, 200);
  assert.equal(ai.calls.length, 1);
  assert.equal(ai.calls[0].headers['x-internal-key'], process.env.AI_INTERNAL_KEY);
});

test('a result is still returned when the database is down (it is just not saved)', async () => {
  const res = await postText('hello');
  const body = await res.json();
  assert.equal(body.risk_label, 'no_significant_indicators');
  assert.equal(body.saved, false);
  assert.equal(body.id, null);
});

test('a wrong shared key (401) is shown as "service unavailable", never as a result', async () => {
  mode = 'unauthorized';
  const res = await postText('hello');
  assert.equal(res.status, 503);
  const body = await res.json();
  assert.match(body.error, /do not assume it is safe/);
  assert.equal(body.risk_label, undefined);
});

test('an AI service crash (500) is shown as "service unavailable"', async () => {
  mode = 'crash';
  const res = await postText('hello');
  assert.equal(res.status, 503);
  assert.equal((await res.json()).risk_label, undefined);
});

test('an AI service that is switched off is shown as "service unavailable"', async () => {
  const saved = process.env.AI_SERVICE_URL;
  process.env.AI_SERVICE_URL = 'http://127.0.0.1:9';
  try {
    const res = await postText('hello');
    assert.equal(res.status, 503);
  } finally {
    process.env.AI_SERVICE_URL = saved;
  }
});

test('URL analysis rejects too-short and too-long links', async () => {
  const short = await fetch(`${srv.url}/api/analyses/url`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url: 'ab' }),
  });
  assert.equal(short.status, 400);
  const long = await fetch(`${srv.url}/api/analyses/url`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url: 'http://a.in/' + 'x'.repeat(2100) }),
  });
  assert.equal(long.status, 400);
  assert.equal(ai.calls.length, 0);
});

test('reputation check is only requested when the user ticks the box (true, not "true")', async () => {
  await fetch(`${srv.url}/api/analyses/url`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url: 'example.com', check_reputation: 'true' }),
  });
  assert.equal(JSON.parse(ai.calls[0].body).check_reputation, false);
});

test('listing my reports needs a login', async () => {
  const res = await fetch(`${srv.url}/api/analyses/mine`);
  assert.equal(res.status, 401);
});

test('the backend never fetches a submitted link itself (only the AI service is called)', async () => {
  const realFetch = globalThis.fetch;
  const seen = [];
  globalThis.fetch = (url, opts) => {
    seen.push(String(url));
    return realFetch(url, opts);
  };
  try {
    for (const url of ['http://169.254.169.254/latest/meta-data/', 'http://localhost:27017/', 'file:///etc/passwd']) {
      await realFetch(`${srv.url}/api/analyses/url`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url }),
      });
    }
    await realFetch(`${srv.url}/api/analyses`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: 'verify at http://127.0.0.1:6379/ now' }),
    });
  } finally {
    globalThis.fetch = realFetch;
  }
  assert.ok(seen.length >= 4);
  for (const u of seen) assert.ok(u.startsWith(process.env.AI_SERVICE_URL), `unexpected fetch: ${u}`);
});
