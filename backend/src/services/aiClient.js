const AI_URL = process.env.AI_SERVICE_URL || 'http://localhost:8000';

async function analyzeText(text) {
  const res = await fetch(`${AI_URL}/api/v1/analyze/text`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) {
    throw new Error(`AI service responded with status ${res.status}`);
  }
  return res.json();
}

module.exports = { analyzeText };
