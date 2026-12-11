#!/usr/bin/env node
// Looks for passwords, keys and tokens in files that Git would commit.
// It prints only the file, line and rule name, never the secret itself.
//
//   node scripts/check-secrets.js            files that are tracked or would be added
//   node scripts/check-secrets.js --history  also every past commit
//
// Exit code 0 = nothing found, 1 = something found.

const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const SELF = path.relative(ROOT, __filename).replace(/\\/g, '/');

const BINARY = /\.(png|jpe?g|gif|webp|ico|mp4|webm|mov|pdf|zip|gz|onnx|pyc|woff2?|ttf|otf|eot)$/i;
const MAX_FILE_BYTES = 2 * 1024 * 1024;

// Values that are clearly placeholders or test data.
const PLACEHOLDER = /^(|your[\w-]*|<[^>]*>|\$\{[^}]*\}|change_?me[\w-]*|paste[\w-]*|example[\w-]*|placeholder|dummy[\w-]*|fake[\w-]*|test[\w-]*|x{3,}[\w-]*|\*+|password|pass|user(name)?|db_?user|process\.env\.\w+)$/i;

const RULES = [
  {
    name: 'database URL with a password',
    re: /(?:mongodb(?:\+srv)?|postgres(?:ql)?):\/\/([^:\s/@'"`]+):([^@\s'"`]+)@([^\s/:'"`$]*)/g,
    // A database on this computer (localhost) is not reachable by anyone else.
    check: (m) => !PLACEHOLDER.test(m[2]) && !/^(YOUR[_-]|<|\[YOUR)/i.test(m[2]) && !/^(localhost|127\.0\.0\.1|\[::1\])$/i.test(m[3]),
  },
  { name: 'Google API key', re: /AIza[0-9A-Za-z_-]{35}/g },
  { name: 'private key block', re: new RegExp('-----BEGIN (?:RSA |EC |DSA |OPENSSH |PGP )?PRIVATE' + ' KEY-----', 'g') },
  { name: 'AWS access key', re: /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/g },
  { name: 'GitHub token', re: /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{36}\b|\bgithub_pat_[A-Za-z0-9_]{50,}/g },
  { name: 'Slack token', re: /\bxox[abprs]-[A-Za-z0-9-]{10,}/g },
  { name: 'Stripe live key', re: /\b(?:sk|rk)_live_[A-Za-z0-9]{16,}/g },
  { name: 'AI provider API key', re: /\bsk-(?:ant-|proj-)?[A-Za-z0-9_-]{32,}/g },
  { name: 'SendGrid key', re: /\bSG\.[A-Za-z0-9_-]{16,}\.[A-Za-z0-9_-]{16,}/g },
  {
    // NAME=value or NAME: "value" for names that hold secrets.
    name: 'secret value assigned',
    re: /\b([A-Z0-9_]*(?:SECRET|PASSWORD|PASSWD|_PASS|API_KEY|_KEY|TOKEN)[A-Z0-9_]*)\s*[=:]\s*['"]?([^\s'"#,;()]+)/g,
    check: (m) => {
      const value = m[2];
      if (PLACEHOLDER.test(value)) return false;
      if (/^(process\.env|os\.getenv|os\.environ|req\.|res\.|this\.|true|false|null|undefined|none)/i.test(value)) return false;
      if (value.length < 12) return false;
      // Code such as KEY = someFunction( or KEY: SomeType is not a secret.
      if (/^[A-Za-z_][\w.]*\(?$/.test(value) && !/\d/.test(value)) return false;
      return true;
    },
  },
];

function git(args) {
  return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
}

function listFiles() {
  const tracked = git(['ls-files', '-z']).split('\0');
  const untracked = git(['ls-files', '-z', '--others', '--exclude-standard']).split('\0');
  return [...new Set([...tracked, ...untracked])].filter(Boolean);
}

function mask(text) {
  if (text.length <= 8) return '****';
  return text.slice(0, 4) + '****';
}

function scanText(text, where, findings) {
  const lines = text.split(/\r?\n/);
  lines.forEach((line, i) => {
    if (line.length > 5000) return;
    for (const rule of RULES) {
      rule.re.lastIndex = 0;
      let m;
      while ((m = rule.re.exec(line))) {
        if (rule.check && !rule.check(m)) continue;
        findings.push({ where: `${where}:${i + 1}`, rule: rule.name, hint: mask(m[0]) });
      }
    }
  });
}

function isEnvFile(file) {
  const base = path.basename(file);
  return /^\.env(\..+)?$/.test(base) && !base.endsWith('.example');
}

function scanWorkingTree() {
  const findings = [];
  const files = listFiles();
  for (const file of files) {
    if (file === SELF) continue;
    if (isEnvFile(file)) {
      findings.push({ where: file, rule: 'a real .env file would be committed', hint: 'add it to .gitignore' });
      continue;
    }
    if (BINARY.test(file)) continue;
    const full = path.join(ROOT, file);
    let stat;
    try { stat = fs.statSync(full); } catch { continue; }
    if (!stat.isFile() || stat.size > MAX_FILE_BYTES) continue;
    scanText(fs.readFileSync(full, 'utf8'), file, findings);
  }
  return { findings, count: files.length };
}

function scanHistory() {
  const findings = [];
  const log = git(['log', '--all', '-p', '--no-color', '--unified=0', '--format=@@COMMIT %h']);
  let commit = '?';
  let file = '?';
  for (const line of log.split(/\r?\n/)) {
    if (line.startsWith('@@COMMIT ')) { commit = line.slice(9); continue; }
    if (line.startsWith('+++ b/')) { file = line.slice(6); continue; }
    if (!line.startsWith('+') || line.startsWith('+++')) continue;
    if (file === SELF || BINARY.test(file)) continue;
    const before = findings.length;
    scanText(line.slice(1), `${commit} ${file}`, findings);
    for (let i = before; i < findings.length; i += 1) findings[i].where = `commit ${commit} ${file}`;
  }
  // The same secret is often added in several commits; show each place once.
  const seen = new Set();
  return findings.filter((f) => {
    const k = f.where + f.rule + f.hint;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

function report(title, findings) {
  if (findings.length === 0) {
    console.log(`  OK  ${title}: nothing found`);
    return;
  }
  console.log(`  !!  ${title}: ${findings.length} possible secret(s)`);
  for (const f of findings) console.log(`      - ${f.where}  [${f.rule}]  ${f.hint}`);
}

function main() {
  const withHistory = process.argv.includes('--history');
  console.log('Secret scan (values are masked)');
  const tree = scanWorkingTree();
  report(`${tree.count} files Git would commit`, tree.findings);
  let historyFindings = [];
  if (withHistory) {
    historyFindings = scanHistory();
    report('Git history (all commits)', historyFindings);
  }
  const failed = tree.findings.length > 0 || historyFindings.length > 0;
  if (failed) {
    console.log('\nRemove the secret from the file, then change (rotate) that password or key,');
    console.log('because anyone who saw the file may already have it.');
  }
  process.exit(failed ? 1 : 0);
}

if (require.main === module) main();

module.exports = { scanText, RULES };
