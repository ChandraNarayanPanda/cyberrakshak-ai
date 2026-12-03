// One JSON object per line. Never log request bodies, query strings, cookies,
// passwords, tokens or keys. Only the fields passed in here are written.

const BLOCKED = /pass|token|secret|key|cookie|authorization|body|query|email|otp/i;

function clean(fields) {
  const out = {};
  for (const [k, v] of Object.entries(fields || {})) {
    if (BLOCKED.test(k)) continue;
    if (v === undefined) continue;
    out[k] = typeof v === 'string' ? v.slice(0, 300) : v;
  }
  return out;
}

function write(level, event, fields) {
  if (process.env.NODE_ENV === 'test' && !process.env.LOG_IN_TESTS) return;
  const line = JSON.stringify({ time: new Date().toISOString(), level, event, ...clean(fields) });
  if (level === 'error' || level === 'warn') process.stderr.write(line + '\n');
  else process.stdout.write(line + '\n');
}

module.exports = {
  info: (event, fields) => write('info', event, fields),
  warn: (event, fields) => write('warn', event, fields),
  error: (event, fields) => write('error', event, fields),
  clean,
};
