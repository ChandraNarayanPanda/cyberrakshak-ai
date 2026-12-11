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
| Vulnerable packages | `npm audit` (all packages) and `pip-audit` (production lock file + installed packages) in `check-all`, also in GitHub Actions; Python packages pinned with hashes | `scripts/check-all.js`, `ai-service/requirements.txt` | yes (0 known vulnerabilities on 2026-12-03) |
| Unsafe production configuration | Server refuses to start if a required secret is missing, short, a placeholder or reused, or if `CLIENT_ORIGIN` is not an exact https origin | `backend/src/config/env.js` | yes |
| Container break-out impact | AI service image runs as a non-root user with read-only code; base image pinned by digest; only `app/` copied in | `ai-service/Dockerfile` | yes (built and run) |
| Clickjacking, sniffing, mixed content on the website | `vercel.json`: X-Frame-Options DENY, nosniff, HSTS, Referrer-Policy, Permissions-Policy, COOP, CSP (report-only first) | `frontend/vercel.json` | yes (local Vercel stand-in; 0 CSP violations) |

## Known gaps (not fixed yet)

1. **Old MongoDB Atlas password.** An early version of `backend/.env.example` held the real Atlas password. The project no longer uses Atlas: **delete that Atlas user (or the cluster)**. `node scripts/check-secrets.js --history` finds nothing in the current Git history.
2. **Client IP behind two proxies is not verified.** `trust proxy` is set (default 1 hop in production, configurable with `TRUST_PROXY`, never `true`). Whether 1 or 2 is right for Vercel + Render must be checked on the real hosts (Step 29). See docs/deployment.md.
3. **The website's CSP is report-only.** All other security headers are enforced. Switch the CSP to enforcing after a week without reports.
4. **Rate limits live in memory.** They reset on restart and are not shared between several server copies.
5. **No automated tests for routes that need the database:** register, login, lockout, reset, sign-out-everywhere, community, admin, account deletion.
6. **Registration reveals whether an email is already registered** (409). Login and forgot-password do not.
7. **The community lookup** tells anyone whether approved reports exist for an exact phone number, UPI ID or email (30 per minute per IP).
8. **No two-factor login, no list of signed-in devices, no leaked-password check.**
9. **Changing `COMMUNITY_HASH_KEY` breaks matching** of existing community reports. There is no key-rotation plan.
10. **No downloadable backups** on the Supabase free tier, and a free project is paused after 7 days without activity.
11. **Audit log and community reports have no automatic deletion.**
12. **The AI service is open in development if no key is set** (it prints a warning). Production refuses to run without one.
13. **The backend connects as Supabase's `postgres` role**, which owns the tables. The tables are in a private schema with row-level security on, so Supabase's public API roles (`anon`, `authenticated`) cannot read them (`node backend/scripts/check-db.js` checks this). The project's API keys are never used and must not be shared.
14. **The database is reachable from the internet** (Render's free plan has no fixed outgoing IP). A long generated database password and TLS are the protection. Set `DATABASE_CA_CERT` so the server certificate is verified too.
15. **Free hosting sleeps.** The first check after a quiet period can take about a minute (the site says checks are unavailable meanwhile, never "safe").
16. **Hindi or Odia written in English letters** is checked with English rules and may get a calm label.

## Reporting a security problem

Write to the contact in the Privacy Policy (to be filled in before launch). Please do not test against other people's accounts.
