// Shared setup for backend tests. No real database, AI service or email is used.
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-jwt-secret-'.padEnd(48, 'x');
process.env.COMMUNITY_HASH_KEY = 'test-community-key-'.padEnd(48, 'y');
process.env.CLIENT_ORIGIN = 'http://localhost:5173';
process.env.AI_INTERNAL_KEY = 'test-internal-key-'.padEnd(48, 'z');
// Port 9 is closed: tests never reach a real AI service by accident.
process.env.AI_SERVICE_URL = 'http://127.0.0.1:9';

const http = require('http');
const mongoose = require('mongoose');

// Without a database, fail fast instead of waiting 10 seconds.
mongoose.set('bufferCommands', false);

const app = require('../src/app');

async function listen(server) {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  return `http://127.0.0.1:${server.address().port}`;
}

async function startApp() {
  const server = http.createServer(app);
  const url = await listen(server);
  return { url, close: () => new Promise((r) => server.close(r)) };
}

// A pretend AI service. It records the headers it receives.
async function startFakeAi(handler) {
  const calls = [];
  const server = http.createServer((req, res) => {
    let body = '';
    req.on('data', (c) => { body += c; });
    req.on('end', () => {
      calls.push({ path: req.url, headers: req.headers, body });
      handler(req, res, body);
    });
  });
  const url = await listen(server);
  process.env.AI_SERVICE_URL = url;
  return { url, calls, close: () => new Promise((r) => server.close(r)) };
}

const SAMPLE_RESULT = {
  risk_label: 'no_significant_indicators',
  categories: [],
  findings: [],
  engine_version: 'rules-0.1.0',
  ml_model: 'not trained yet',
};

module.exports = { startApp, startFakeAi, SAMPLE_RESULT };
