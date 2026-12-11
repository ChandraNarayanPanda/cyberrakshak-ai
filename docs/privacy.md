# Privacy: data map

For developers and reviewers. The user-facing version is the Privacy Policy page (`frontend/src/pages/PrivacyPolicy.tsx`). **Keep both in sync with the code.**

## Principles

- Do not store raw messages, links pages, images or documents.
- Collect the minimum. Delete automatically.
- Anything sent to a third party is opt-in and explained on screen.
- No tracking, ads or analytics. No model training on user data.

## What is stored (Supabase PostgreSQL, schema `cyberrakshak`)

| Collection | Fields | Linked to a person? | Deleted |
|---|---|---|---|
| `users` | name, email, bcrypt password hash, role, status, emailVerified, failedLogins, lockUntil, tokenVersion, preferences (retentionDays, saveReports), createdAt | yes | when the user deletes the account |
| `analyses` | inputType, riskLabel, categories, findings (ruleId, title, category, severity, **evidence**: up to 3 snippets of up to 120 characters per finding, numbers of 4+ digits masked; link parts; masked UPI payee and amount), engineVersion, mlModel, createdAt, expiresAt | only if logged in | TTL: 7/30/90 days (user's choice, default 30); guests 30 days. Not saved at all if the user turned saving off |
| `feedback` | analysisId, userId or null, rating, note (≤ 500, numbers of 6+ digits masked), inputType, riskLabel, engineVersion | optional | TTL 180 days; also with "delete my reports" and account deletion |
| `auth_tokens` | userId, type (verify_email / reset_password), **hash** of the link code, expiresAt | yes | TTL at expiry (24 h / 1 h); also on account deletion |
| `communityreports` | category, indicatorType, indicatorValue (**links only**), indicatorHash (keyed HMAC), display (masked), description (≤ 500, long numbers and emails hidden), reporters (user IDs), createdBy, status, moderation fields, disputes (userId, reason) | reporters by ID | **no automatic deletion**; moderator can remove. Account deletion removes the user's ID from reporters, disputes and createdBy |
| `auditlogs` | adminId, action, targetType, targetId, note, createdAt | admins only | **no automatic deletion** |

"TTL" here means an expiry date (`expires_at`) on each row. PostgreSQL has no automatic expiry, so the backend deletes expired rows when it starts and then every hour, and every read skips expired rows, so an expired result is never shown even while the server sleeps (`backend/src/config/db.js`, tested in `backend/tests/db.test.js`).

## What is NOT stored

- The full message, job description, screenshot, OCR text or QR image.
- Passwords (only bcrypt hashes) and raw email-link codes (only SHA-256 hashes).
- IP addresses (not in our logs or database).
- Anything from the chatbot or quiz (they run in the browser).

## In the browser

| Name | Type | Purpose | Lifetime |
|---|---|---|---|
| `cr_token` | cookie (HttpOnly, SameSite=Lax, Secure in production) | login | 7 days |
| `cr_chat_teaser` | sessionStorage | show the chat greeting once per visit | until the tab closes |

The Inter font is self-hosted. The page loads no third-party resources (checked in a browser test).

## Third parties

| Who | Receives | When | Notes |
|---|---|---|---|
| Supabase | everything in the table above | always | Region chosen when the project is created (Mumbai recommended). Free tier has no downloadable backups |
| Google Safe Browsing | one link address | only if the user ticks the box and a key is configured | non-commercial use only; a commercial launch needs Google Web Risk |
| Email provider (SMTP) | user's email + verification/reset email content | when those emails are sent | provider not chosen yet. In development emails are printed in the terminal |
| Hosting providers | server logs incl. IP addresses (their own logs) | always, once deployed | not deployed yet |

## Logs

Backend writes one JSON line per request: time, method, path **without query string**, status, duration, request ID. Errors: event name and error message. A blocklist drops fields named like password, token, secret, key, cookie, authorization, body, query, email, otp.
Development only: when SMTP is not configured, the backend prints verification and reset emails (including the link) in its own terminal. In production this is refused.

## User rights in the product

Privacy Center: saving on/off, retention 7/30/90, export (JSON), delete all reports and feedback, delete account (password required).
Guests' summaries cannot be found or deleted early, because they are not linked to anyone.
