# Security

This page lists what we protect against, how, and what is **not** done yet. It is honest on purpose: the "Known gaps" section matters as much as the rest.

## What we protect

- User accounts (email, password hash, sessions).
- Saved result summaries, feedback and community reports.
- The private keys: `JWT_SECRET`, `COMMUNITY_HASH_KEY`, `AI_INTERNAL_KEY`, the database password, SMTP password, Google key.
- People named in community reports (phone numbers, UPI IDs, emails).
- Users from wrong advice: a failed check must never look like a "safe" result.

## Threats and controls

| Threat | Control | Where | Tested |
|---|---|---|---|
| Password guessing | bcrypt hashes; 8 failures → 15-minute lock (same answer as a wrong password); rate limit 30 per 15 min; password policy | `authController.js`, `utils/password.js` | policy: yes. Lockout: **no** (needs a database) |
| Stolen session cookie | HttpOnly, SameSite=Lax, Secure in production; 7-day expiry; "sign out everywhere" raises a session version | `middleware/auth.js` | sign-out-everywhere: **no** (needs a database) |
| Cross-site request forgery | For logged-in requests that change data, `Origin`/`Referer` must exactly match `CLIENT_ORIGIN` | `middleware/csrf.js` | yes (7 tests, including look-alike origins) |
| Cross-origin reading | CORS allows only `CLIENT_ORIGIN` | `app.js` | yes |
| Someone calls the AI service directly | `X-Internal-Key` shared key, compared in constant time; production with no key refuses everything | `ai-service/app/security.py` | yes |
| SSRF (making our server fetch internal addresses) | Links are **never opened**, by the backend or the AI service. Only the optional Google check sends a link address, to Google only | analyzers | yes: all network access is blocked in tests, including for `169.254.169.254`, `localhost`, `file://`, `gopher://` |
| Prompt injection ("ignore previous instructions") | There is no language model. Rules treat all text as data, so instructions cannot change a result | analyzers | yes (messages, job offers, QR codes, screenshots) |
| Code execution from content | No `eval`, templates or shell. Process launching is blocked in tests | analyzers | yes |
| Hidden-character tricks (zero-width, fullwidth) | Unicode NFKC + removal of invisible format characters before the rules | `ai-service/app/services/normalize.py` | yes |
| Slow-regex attacks (ReDoS) | Input limits (5000 characters, 2048 for links) and tests that the longest inputs finish in under 2 seconds | analyzers | yes |
| Malicious uploads | 5 MB limit, type checked from the bytes (PNG/JPEG/WEBP only), pixel limit (25 MP), kept in memory only | `middleware/upload.js`, `qr_analyzer.py` | yes |
| XSS through results | React escapes all text. Evidence is plain strings. The API answers JSON only. Validation errors never echo input | frontend, `ai-service/app/main.py` | partly (API side tested; no browser XSS test) |
| Leaking secrets | `.env` files are git-ignored; `scripts/check-secrets.js` scans files (and `--history`); logs drop secret-looking fields | `scripts/`, `utils/logger.js` | yes |
| Leaking personal data in logs | Logs hold method, path without query, status, time, request ID. No bodies, cookies or IPs | `utils/logger.js`, `middleware/requestContext.js` | yes |
| Naming people in public | Phones, UPI IDs and emails stored only as keyed HMAC hashes + masked form; only approved link reports are public; moderation; disputes | `communityController.js` | utilities: yes. Routes: **no** (need a database) |
| Admin abuse | Admins only from the command line; audit log of moderator actions | `scripts/make-admin.js`, `AuditLog` | **no** (needs a database) |
| Error pages leaking details | Safe error handler returns a generic message + request ID | `middleware/errorHandler.js` | yes |
| Vulnerable packages | `npm audit` (all packages) in `check-all`; `pip-audit` if installed | `scripts/check-all.js` | npm: yes. pip-audit: **not installed** |

## Known gaps (not fixed yet)

1. **Old database password in Git history.** `backend/.env.example` once held the real Atlas password (commits `e31a8ae`, `ff11169`). The repository has never been pushed. **Rotate the password** before pushing anywhere.
2. **No `trust proxy` setting yet.** Behind a hosting proxy, rate limits may see every user as one IP. Planned for Step 28.
3. **No security headers on the website itself** (CSP, frame blocking). Helmet protects only API responses. Planned for Step 28 (CSP report-only first).
4. **Rate limits live in memory.** They reset on restart and are not shared between several server copies.
5. **No automated tests for routes that need the database:** register, login, lockout, reset, sign-out-everywhere, community, admin, account deletion.
6. **Registration reveals whether an email is already registered** (409). Login and forgot-password do not.
7. **The community lookup** tells anyone whether approved reports exist for an exact phone number, UPI ID or email (30 per minute per IP).
8. **No two-factor login, no list of signed-in devices, no leaked-password check.**
9. **Changing `COMMUNITY_HASH_KEY` breaks matching** of existing community reports. There is no key-rotation plan.
10. **No backups** on the MongoDB Atlas free tier.
11. **Audit log and community reports have no automatic deletion.**
12. **The AI service is open in development if no key is set** (it prints a warning). Production refuses to run without one.
13. **Python packages are not pinned** to exact versions, and `pip-audit` is not installed.
14. **Backend dev tool `nodemon`** brings 2 moderate `minimatch` advisories. Fixing needs `--force`, which we do not use. It is not part of production.
15. **Frontend lint does not run** (typescript-eslint does not support TypeScript 7 yet).
16. **Hindi or Odia written in English letters** is checked with English rules and may get a calm label.

## Reporting a security problem

Write to the contact in the Privacy Policy (to be filled in before launch). Please do not test against other people's accounts.
