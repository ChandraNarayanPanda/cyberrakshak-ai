#!/usr/bin/env node
// Checks a deployed CyberRakshak AI from the outside.
//
//   node scripts/smoke-test.js --site https://your-site.vercel.app --ai https://cyberrakshak-ai.onrender.com --email you+smoke@gmail.com
//
//   --site   the website address (Vercel). Required.
//   --ai     the AI service address. Optional: checks that it refuses direct calls.
//   --email  an inbox you own. Optional: needed for the sign-up tests, because sign-up sends
//            a real verification email. Gmail "+" addresses work (you+smoke@gmail.com).
//            The throwaway account is deleted at the end.
//
// Free hosting may be asleep; the first check waits up to 3 minutes for it to wake up.
// Exit code 0 = everything passed.

const crypto = require('crypto');

function arg(name) {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : undefined;
}

const SITE = (arg('site') || '').replace(/\/+$/, '');
const AI = (arg('ai') || '').replace(/\/+$/, '');
const EMAIL = arg('email');
if (!SITE) {
  console.error('Usage: node scripts/smoke-test.js --site https://your-site.vercel.app [--ai https://...onrender.com] [--email you+smoke@gmail.com]');
  process.exit(2);
}
const ORIGIN = new URL(SITE).origin;
const HTTPS = SITE.startsWith('https://');

const results = [];
function report(status, name, detail = '') {
  results.push(status);
  console.log(`${status.padEnd(4)}  ${name}${detail ? `  -- ${detail}` : ''}`);
}
const check = (name, ok, detail) => report(ok ? 'PASS' : 'FAIL', name, detail);

async function request(url, { method = 'GET', body, cookie, origin = ORIGIN, timeout = 60000 } = {}) {
  const headers = { Origin: origin };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (cookie) headers.Cookie = cookie;
  const res = await fetch(url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), redirect: 'manual', signal: AbortSignal.timeout(timeout) });
  let json = null;
  const text = await res.text();
  try { json = JSON.parse(text); } catch { /* not JSON */ }
  return { res, json, text };
}

async function main() {
  console.log(`Smoke test for ${SITE}\n`);

  // ---- wake up and health
  let health = null;
  const until = Date.now() + 180000;
  while (Date.now() < until) {
    try {
      const r = await request(`${SITE}/api/health`, { timeout: 30000 });
      if (r.json && r.json.status === 'ok') {
        health = r.json;
        if (health.database === 'connected' && health.analysis === 'available') break;
      }
    } catch { /* still waking up */ }
    process.stdout.write('.');
    await new Promise((r) => setTimeout(r, 5000));
  }
  if (health) process.stdout.write('\n');
  check('backend answers through the website (/api/health)', !!health);
  check('database connected', health && health.database === 'connected', health ? health.database : 'no answer');
  check('analysis service available', health && health.analysis === 'available', health ? health.analysis : 'no answer');

  // ---- website and its headers
  const home = await fetch(SITE, { signal: AbortSignal.timeout(30000) });
  const html = await home.text();
  check('website loads', home.ok && html.includes('<div id="root">'), `HTTP ${home.status}`);
  check('page refresh on a deep link works (SPA fallback)', (await (await fetch(`${SITE}/privacy`)).text()).includes('<div id="root">'));
  check('HTTPS', HTTPS, HTTPS ? '' : 'the site is not on https://');
  const h = (n) => home.headers.get(n);
  check('header X-Frame-Options', !!h('x-frame-options'));
  check('header X-Content-Type-Options', h('x-content-type-options') === 'nosniff');
  check('header Strict-Transport-Security', !!h('strict-transport-security'));
  check('header Content-Security-Policy (report-only or enforced)', !!(h('content-security-policy') || h('content-security-policy-report-only')));
  check('header Referrer-Policy', !!h('referrer-policy'));

  // ---- one text analysis
  const a = await request(`${SITE}/api/analyses`, { method: 'POST', body: { text: 'Your KYC is pending and your account will be blocked today. Share the OTP sent to your phone now.' }, timeout: 90000 });
  check('message check works', a.res.ok && ['caution', 'high_concern'].includes(a.json && a.json.risk_label), a.json ? a.json.risk_label || a.json.error : `HTTP ${a.res.status}`);

  // ---- sign-up, cookie, CSRF, delete
  if (!EMAIL) {
    report('SKIP', 'sign-up, login cookie, CSRF and delete', 'add --email you+smoke@yourmail.com to run them');
  } else {
    const at = EMAIL.indexOf('@');
    const email = `${EMAIL.slice(0, at)}${EMAIL.slice(0, at).includes('+') ? '' : '+'}smoke${crypto.randomBytes(3).toString('hex')}${EMAIL.slice(at)}`;
    const password = `Smoke-${crypto.randomBytes(9).toString('base64url')}`;
    const reg = await request(`${SITE}/api/auth/register`, { method: 'POST', body: { displayName: 'Smoke Test', email, password } });
    check('throwaway account created', reg.res.status === 201 || reg.res.status === 200, reg.json && reg.json.error ? reg.json.error : `HTTP ${reg.res.status}`);
    const setCookie = (reg.res.headers.getSetCookie ? reg.res.headers.getSetCookie() : [reg.res.headers.get('set-cookie')]).find((c) => c && c.startsWith('cr_token='));
    check('login cookie is set', !!setCookie);
    if (setCookie) {
      const flags = setCookie.toLowerCase();
      check('cookie is HttpOnly', flags.includes('httponly'));
      check('cookie is SameSite=Lax', flags.includes('samesite=lax'));
      if (HTTPS) check('cookie is Secure', flags.includes('secure'));
      else report('SKIP', 'cookie is Secure', 'only possible on https');
      check('cookie belongs to the website (first-party, no Domain set)', !/;\s*domain=/i.test(setCookie));
      const cookie = setCookie.split(';')[0];
      const me = await request(`${SITE}/api/auth/me`, { cookie });
      check('logged in with the cookie', me.json && me.json.user && me.json.user.email === email.toLowerCase());
      const csrf = await request(`${SITE}/api/auth/logout-all`, { method: 'POST', cookie, origin: 'https://evil.example' });
      check('CSRF: a request from another website is blocked', csrf.res.status === 403, `HTTP ${csrf.res.status}`);
      const del = await request(`${SITE}/api/me`, { method: 'DELETE', cookie, body: { password } });
      check('throwaway account deleted', del.res.ok, `HTTP ${del.res.status}`);
    }
  }

  // ---- the AI service must refuse outsiders
  if (!AI) {
    report('SKIP', 'AI service refuses direct calls', 'add --ai https://... to run it');
  } else {
    const direct = await request(`${AI}/api/v1/analyze/text`, { method: 'POST', body: { text: 'hello there friend' }, timeout: 90000 });
    check('AI service refuses calls without the key (401)', direct.res.status === 401, `HTTP ${direct.res.status}`);
    const docs = await request(`${AI}/docs`);
    check('AI service /docs is not public', docs.res.status === 401 || docs.res.status === 404, `HTTP ${docs.res.status}`);
  }

  const failed = results.filter((s) => s === 'FAIL').length;
  const skipped = results.filter((s) => s === 'SKIP').length;
  console.log(`\n${results.length - failed - skipped} passed, ${failed} failed, ${skipped} skipped`);
  process.exit(failed ? 1 : 0);
}

main().catch((err) => {
  console.error(`Smoke test crashed: ${err.message}`);
  process.exit(1);
});
