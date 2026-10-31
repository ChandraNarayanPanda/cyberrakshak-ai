const AI_URL = process.env.AI_SERVICE_URL || 'http://localhost:8000';

async function post(path, body) {
  const res = await fetch(`${AI_URL}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) {
    throw new Error(`AI service responded with status ${res.status}`);
  }
  return res.json();
}

const analyzeText = (text) => post('/api/v1/analyze/text', { text });
const analyzeUrl = (url) => post('/api/v1/analyze/url', { url });
const analyzeJob = (payload) => post('/api/v1/analyze/job-offer', payload);

module.exports = { analyzeText, analyzeUrl, analyzeJob };

