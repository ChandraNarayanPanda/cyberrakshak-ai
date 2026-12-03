const aiUrl = () => process.env.AI_SERVICE_URL || 'http://localhost:8000';

// The private shared key proves to the AI service that the call comes from this backend.
function authHeaders(extra = {}) {
  const headers = { ...extra };
  const key = (process.env.AI_INTERNAL_KEY || '').trim();
  if (key) headers['X-Internal-Key'] = key;
  return headers;
}

async function parse(res) {
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const err = new Error(`AI service responded with status ${res.status}`);
    err.status = res.status;
    err.detail = typeof body.detail === 'string' ? body.detail : undefined;
    throw err;
  }
  return res.json();
}

async function post(path, body) {
  const res = await fetch(`${aiUrl()}${path}`, {
    method: 'POST',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  });
  return parse(res);
}

const analyzeText = (text) => post('/api/v1/analyze/text', { text });
const analyzeUrl = (url, checkReputation = false) => post('/api/v1/analyze/url', { url, check_reputation: checkReputation });
const analyzeJob = (payload) => post('/api/v1/analyze/job-offer', payload);

async function analyzeQr(buffer, mimeType, contextReceive) {
  const form = new FormData();
  form.append('image', new Blob([buffer], { type: mimeType }), 'upload');
  form.append('context_receive', contextReceive ? 'true' : 'false');
  const res = await fetch(`${aiUrl()}/api/v1/analyze/qr`, {
    method: 'POST',
    headers: authHeaders(),
    body: form,
    signal: AbortSignal.timeout(25000),
  });
  return parse(res);
}

async function analyzeScreenshot(buffer, mimeType) {
  const form = new FormData();
  form.append('image', new Blob([buffer], { type: mimeType }), 'upload');
  const res = await fetch(`${aiUrl()}/api/v1/analyze/image`, {
    method: 'POST',
    headers: authHeaders(),
    body: form,
    signal: AbortSignal.timeout(60000),
  });
  return parse(res);
}

module.exports = { authHeaders, analyzeText, analyzeUrl, analyzeJob, analyzeQr, analyzeScreenshot };


