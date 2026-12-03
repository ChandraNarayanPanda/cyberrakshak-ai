require('./helpers');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { sniff } = require('../src/middleware/upload');
const { passwordProblem } = require('../src/utils/password');
const { newToken, hashToken } = require('../src/utils/tokens');
const { hashIndicator, normalize, cleanText } = require('../src/utils/indicators');
const logger = require('../src/utils/logger');
const { authHeaders } = require('../src/services/aiClient');

// ---- upload type sniffing ----
test('sniff detects PNG, JPEG and WEBP from the real bytes', () => {
  assert.equal(sniff(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0])), 'image/png');
  assert.equal(sniff(Buffer.from([0xff, 0xd8, 0xff, 0xe0])), 'image/jpeg');
  assert.equal(sniff(Buffer.from('RIFF\0\0\0\0WEBPVP8 ', 'binary')), 'image/webp');
});

test('sniff rejects SVG, HTML, PDF, EXE and empty files', () => {
  assert.equal(sniff(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>')), null);
  assert.equal(sniff(Buffer.from('<html><script>alert(1)</script>')), null);
  assert.equal(sniff(Buffer.from('%PDF-1.7')), null);
  assert.equal(sniff(Buffer.from('MZ\x90\x00')), null);
  assert.equal(sniff(Buffer.alloc(0)), null);
});

// ---- password policy ----
test('password policy rejects short, long, common and repeated passwords', () => {
  assert.ok(passwordProblem('short'));
  assert.ok(passwordProblem('a'.repeat(129)));
  assert.ok(passwordProblem('Password123'));
  assert.ok(passwordProblem('aaaaaaaaaa'));
  assert.ok(passwordProblem(''));
  assert.ok(passwordProblem(undefined));
});

test('password policy rejects passwords that contain the email name', () => {
  assert.ok(passwordProblem('ravikumar-2026!', 'ravikumar99@example.com'));
});

test('password policy accepts a reasonable passphrase', () => {
  assert.equal(passwordProblem('blue-tiger-river-42', 'ravi@example.com'), null);
});

// ---- tokens ----
test('tokens are random and only the hash is meant for storage', () => {
  const a = newToken();
  const b = newToken();
  assert.notEqual(a.raw, b.raw);
  assert.equal(a.hash, hashToken(a.raw));
  assert.notEqual(a.hash, a.raw);
  assert.match(a.hash, /^[0-9a-f]{64}$/);
});

// ---- community indicators ----
test('phone numbers are normalised and masked', () => {
  const p = normalize('phone', '+91 98765 43210');
  assert.equal(p.value, '9876543210');
  assert.equal(p.display, '98******10');
  assert.equal(normalize('phone', '12345'), null);
});

test('UPI IDs and emails are masked for display', () => {
  assert.equal(normalize('upi', 'Ravi.Kumar@okaxis').display, 'ra****@okaxis');
  assert.equal(normalize('email', 'someone@example.com').display, 'so****@example.com');
  assert.equal(normalize('upi', 'not a upi'), null);
});

test('URLs drop query strings and are defanged for display', () => {
  const u = normalize('url', 'https://www.evil-login.example/verify?token=SECRET123#x');
  assert.equal(u.value, 'evil-login.example/verify');
  assert.ok(!u.display.includes('SECRET'));
  assert.ok(u.display.includes('[.]'));
  assert.equal(normalize('url', 'javascript:alert(1)'), null);
  assert.equal(normalize('url', 'ftp://files.example.com'), null);
});

test('indicator hashes are keyed and never contain the raw value', () => {
  const h = hashIndicator('phone', '9876543210');
  assert.match(h, /^[0-9a-f]{64}$/);
  assert.ok(!h.includes('9876543210'));
  assert.notEqual(h, hashIndicator('upi', '9876543210'));
});

test('cleanText hides long numbers and email addresses', () => {
  const out = cleanText('Call 9876543210 or mail me at a.b@example.com now', 200);
  assert.ok(!out.includes('9876543210'));
  assert.ok(!out.includes('a.b@example.com'));
  assert.equal(cleanText('x'.repeat(500), 50).length, 50);
  assert.equal(cleanText(42, 50), '');
});

// ---- logger ----
test('logger drops secret-looking and body fields', () => {
  const out = logger.clean({
    requestId: 'r1', password: 'p', token: 't', AI_INTERNAL_KEY: 'k', cookie: 'c', body: 'b', query: 'q', email: 'e', status: 200,
  });
  assert.deepEqual(out, { requestId: 'r1', status: 200 });
});

// ---- AI client headers ----
test('AI client adds the shared key header only when a key is set', () => {
  assert.equal(authHeaders()['X-Internal-Key'], process.env.AI_INTERNAL_KEY);
  const saved = process.env.AI_INTERNAL_KEY;
  process.env.AI_INTERNAL_KEY = '';
  try {
    assert.equal(authHeaders()['X-Internal-Key'], undefined);
  } finally {
    process.env.AI_INTERNAL_KEY = saved;
  }
});
