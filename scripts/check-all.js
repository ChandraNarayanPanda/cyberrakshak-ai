#!/usr/bin/env node
// Runs every check for CyberRakshak AI and prints PASS / FAIL / WARN / SKIP.
//
//   node scripts/check-all.js             everything
//   node scripts/check-all.js --no-audit  skip npm audit and pip-audit (they need internet)
//
// FAIL = must be fixed. WARN = known, non-blocking problem. SKIP = could not run here (reason shown).
// Exit code 1 if anything FAILED.

const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const BACKEND = path.join(ROOT, 'backend');
const FRONTEND = path.join(ROOT, 'frontend');
const AI = path.join(ROOT, 'ai-service');
const isWin = process.platform === 'win32';
const noAudit = process.argv.includes('--no-audit');

function run(cmd, args, cwd, { shell = false } = {}) {
  const started = Date.now();
  const r = spawnSync(cmd, args, {
    cwd,
    shell,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
    env: { ...process.env, FORCE_COLOR: '0', NO_COLOR: '1' },
  });
  return {
    code: r.error ? -1 : r.status,
    out: `${r.stdout || ''}${r.stderr || ''}`,
    error: r.error,
    seconds: ((Date.now() - started) / 1000).toFixed(1),
  };
}

const npm = (args, cwd) => run('npm', args, cwd, { shell: isWin });

function lastLines(text, n = 15) {
  return text.trim().split(/\r?\n/).slice(-n).map((l) => `      ${l}`).join('\n');
}

function findPython() {
  const venv = isWin ? path.join(AI, '.venv', 'Scripts', 'python.exe') : path.join(AI, '.venv', 'bin', 'python');
  if (fs.existsSync(venv)) return venv;
  for (const candidate of isWin ? ['python', 'py'] : ['python3', 'python']) {
    const r = run(candidate, ['--version'], AI);
    if (r.code === 0) return candidate;
  }
  return null;
}

// ---------- checks ----------

function secretScan() {
  const r = run(process.execPath, [path.join(__dirname, 'check-secrets.js')], ROOT);
  return { status: r.code === 0 ? 'PASS' : 'FAIL', detail: r.code === 0 ? 'no secrets in files Git would commit' : lastLines(r.out), seconds: r.seconds };
}

function backendTests() {
  const r = npm(['test'], BACKEND);
  // "ℹ pass 12" (spec reporter) or "# pass 12" (TAP reporter, used by some Node versions in CI).
  const pass = (r.out.match(/(?:ℹ|#) pass (\d+)/) || [])[1];
  const fail = (r.out.match(/(?:ℹ|#) fail (\d+)/) || [])[1];
  const summary = pass !== undefined ? `${pass} passed, ${fail} failed` : 'no summary found';
  return { status: r.code === 0 ? 'PASS' : 'FAIL', detail: r.code === 0 ? summary : `${summary}\n${lastLines(r.out, 30)}`, seconds: r.seconds };
}

function aiTests(python) {
  if (!python) return { status: 'SKIP', detail: 'Python not found. Create ai-service/.venv first (see README).' };
  const r = run(python, ['-m', 'pytest', '-q', '-p', 'no:warnings', '-p', 'no:cacheprovider'], AI);
  const summary = (r.out.match(/\d+ passed[^\n]*|\d+ failed[^\n]*/) || ['no summary found'])[0].trim();
  return { status: r.code === 0 ? 'PASS' : 'FAIL', detail: r.code === 0 ? summary : `${summary}\n${lastLines(r.out, 30)}`, seconds: r.seconds };
}

function untrustedInputTests(python) {
  if (!python) return { status: 'SKIP', detail: 'Python not found.' };
  const r = run(python, ['-m', 'pytest', '-q', '-p', 'no:warnings', '-p', 'no:cacheprovider', 'tests/test_untrusted_input.py'], AI);
  const summary = (r.out.match(/\d+ passed[^\n]*|\d+ failed[^\n]*/) || ['no summary found'])[0].trim();
  return {
    status: r.code === 0 ? 'PASS' : 'FAIL',
    detail: r.code === 0 ? `${summary} (injection, no network, no execution, huge/odd input)` : `${summary}\n${lastLines(r.out, 30)}`,
    seconds: r.seconds,
  };
}

function evaluationSuite(python) {
  if (!python) return { status: 'SKIP', detail: 'Python not found.' };
  const r = run(python, ['-m', 'evaluation.run', '--check'], AI);
  const line = (r.out.match(/any warning:[^\n]*/) || [''])[0].trim();
  if (r.code === 0) return { status: 'PASS', detail: `docs/model-evaluation.md is up to date. Synthetic data, NOT real-world accuracy. ${line}`, seconds: r.seconds };
  return { status: 'FAIL', detail: `${lastLines(r.out, 15)}\n      Fix: cd ai-service; .venv\\Scripts\\python.exe -m evaluation.run`, seconds: r.seconds };
}

function frontendBuild() {
  const r = npm(['run', 'build'], FRONTEND);
  return { status: r.code === 0 ? 'PASS' : 'FAIL', detail: r.code === 0 ? 'TypeScript check and Vite build OK' : lastLines(r.out, 30), seconds: r.seconds };
}

function frontendLint() {
  const r = npm(['run', 'lint'], FRONTEND);
  if (r.code === 0) return { status: 'PASS', detail: 'no lint errors', seconds: r.seconds };
  if (/typescript-eslint does not support TS 7/.test(r.out)) {
    return { status: 'WARN', detail: 'Known tool problem: typescript-eslint does not support TypeScript 7 yet. Lint did not run.', seconds: r.seconds };
  }
  return { status: 'FAIL', detail: lastLines(r.out, 30), seconds: r.seconds };
}

function npmAudit(dir, label) {
  if (noAudit) return { status: 'SKIP', detail: '--no-audit was given' };
  // All packages, including developer tools: a critical bug in a dev tool still runs on your computer.
  const r = npm(['audit', '--json'], dir);
  let data;
  try {
    const text = r.out.replace(/^\uFEFF/, '');
    data = JSON.parse(text.slice(text.indexOf('{')));
  } catch {
    return { status: 'SKIP', detail: `could not read npm audit output for ${label} (offline?)`, seconds: r.seconds };
  }
  if (data.error) return { status: 'SKIP', detail: `npm audit could not run for ${label}: ${data.error.summary || 'network error'}`, seconds: r.seconds };
  const v = (data.metadata && data.metadata.vulnerabilities) || {};
  const high = (v.high || 0) + (v.critical || 0);
  const total = v.total || 0;
  const detail = `${total} known vulnerabilities in all packages (high/critical: ${high})`;
  if (high > 0) return { status: 'FAIL', detail: `${detail}. Run "npm audit" in ${label} to see them. Do not use --force.`, seconds: r.seconds };
  if (total > 0) return { status: 'WARN', detail, seconds: r.seconds };
  return { status: 'PASS', detail, seconds: r.seconds };
}

function pipAudit(python) {
  if (noAudit) return { status: 'SKIP', detail: '--no-audit was given' };
  if (!python) return { status: 'SKIP', detail: 'Python not found' };
  const probe = run(python, ['-m', 'pip_audit', '--version'], AI);
  if (probe.code !== 0) {
    return { status: 'SKIP', detail: 'pip-audit is not installed. Install it with: ai-service\\.venv\\Scripts\\python.exe -m pip install -r requirements-dev.txt' };
  }
  // 1) the production lock file (what the Docker image installs), 2) everything installed locally.
  const lock = run(python, ['-m', 'pip_audit', '-r', 'requirements.txt', '--no-deps', '--disable-pip', '--progress-spinner', 'off'], AI);
  const local = run(python, ['-m', 'pip_audit', '--progress-spinner', 'off'], AI);
  const offline = (x) => /ConnectionError|Max retries|Failed to resolve|getaddrinfo/i.test(x.out);
  if (offline(lock) || offline(local)) return { status: 'SKIP', detail: 'pip-audit needs internet', seconds: lock.seconds };
  if (lock.code !== 0) return { status: 'FAIL', detail: `production lock file (requirements.txt):\n${lastLines(lock.out, 20)}`, seconds: lock.seconds };
  if (local.code !== 0) return { status: 'FAIL', detail: `installed packages (.venv):\n${lastLines(local.out, 20)}`, seconds: local.seconds };
  return { status: 'PASS', detail: 'no known vulnerabilities in the production lock file or the installed packages', seconds: (Number(lock.seconds) + Number(local.seconds)).toFixed(1) };
}

// ---------- main ----------

function main() {
  console.log('CyberRakshak AI - running all checks. This takes about a minute.\n');
  const python = findPython();
  const checks = [
    ['Secret scan', secretScan],
    ['Backend tests', backendTests],
    ['AI service tests', () => aiTests(python)],
    ['Untrusted-input tests', () => untrustedInputTests(python)],
    ['Evaluation suite (synthetic)', () => evaluationSuite(python)],
    ['Frontend build', frontendBuild],
    ['Frontend lint', frontendLint],
    ['npm audit (backend)', () => npmAudit(BACKEND, 'backend')],
    ['npm audit (frontend)', () => npmAudit(FRONTEND, 'frontend')],
    ['pip-audit (ai-service)', () => pipAudit(python)],
  ];

  const results = [];
  for (const [name, fn] of checks) {
    process.stdout.write(`- ${name} ... `);
    let r;
    try {
      r = fn();
    } catch (err) {
      r = { status: 'FAIL', detail: `the check itself crashed: ${err.message}` };
    }
    console.log(r.status + (r.seconds ? ` (${r.seconds}s)` : ''));
    results.push({ name, ...r });
  }

  console.log('\n================ SUMMARY ================');
  for (const r of results) {
    console.log(`${r.status.padEnd(5)} ${r.name}`);
    if (r.detail) console.log(r.detail.startsWith('      ') ? r.detail : `      ${r.detail}`);
  }
  const count = (s) => results.filter((r) => r.status === s).length;
  console.log(`\nPASS ${count('PASS')}  FAIL ${count('FAIL')}  WARN ${count('WARN')}  SKIP ${count('SKIP')}`);
  process.exit(count('FAIL') > 0 ? 1 : 0);
}

main();
