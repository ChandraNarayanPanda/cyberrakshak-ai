const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { startApp, startFakeAi } = require('./helpers');
const { resetHealthCache } = require('../src/services/aiClient');

let srv;
let ai;
let aiUp = true;

before(async () => {
  ai = await startFakeAi((req, res) => {
    res.writeHead(aiUp ? 200 : 500, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: aiUp ? 'ok' : 'error' }));
  });
  srv = await startApp();
});

after(async () => {
  await srv.close();
  await ai.close();
});

beforeEach(() => {
  aiUp = true;
  resetHealthCache();
});

const health = async () => (await fetch(`${srv.url}/api/health`)).json();

test('health reports analysis "available" when the AI service answers', async () => {
  assert.equal((await health()).analysis, 'available');
  assert.equal(ai.calls[ai.calls.length - 1].path, '/api/v1/health');
});

test('health reports analysis "unavailable" when the AI service errors', async () => {
  aiUp = false;
  const body = await health();
  assert.equal(body.status, 'ok');
  assert.equal(body.analysis, 'unavailable');
});

test('health reports analysis "unavailable" when the AI service is switched off', async () => {
  const saved = process.env.AI_SERVICE_URL;
  process.env.AI_SERVICE_URL = 'http://127.0.0.1:9';
  try {
    assert.equal((await health()).analysis, 'unavailable');
  } finally {
    process.env.AI_SERVICE_URL = saved;
  }
});

test('the AI health result is cached for a short time', async () => {
  await health();
  const before = ai.calls.length;
  await health();
  await health();
  assert.equal(ai.calls.length, before);
});
