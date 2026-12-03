# API reference

Base URL in development: `http://localhost:5000`. All bodies are JSON unless marked "form upload".

## Common rules

- **Login:** an HttpOnly cookie `cr_token` (7 days), set by register and login. Browsers must send it with `credentials: 'include'`.
- **CSRF:** any `POST`, `PATCH` or `DELETE` that carries the login cookie must have an `Origin` (or `Referer`) that exactly matches `CLIENT_ORIGIN`. Otherwise: `403`.
- **Body size:** JSON bodies over 100 kB get `413`.
- **Request ID:** every response has an `X-Request-Id` header. Error bodies include `requestId`.
- **Errors** look like `{ "error": "Plain-language message" }`.

| Status | Meaning |
|---|---|
| 400 | Invalid input, or broken JSON (`"The request was not valid JSON."`) |
| 401 | Not logged in, or wrong password |
| 403 | Blocked by the CSRF check, email not verified, or not an administrator |
| 404 | Not found |
| 409 | Conflict (for example a duplicate report or wrong moderation state) |
| 413 | Body or image too large |
| 415 | Upload is not PNG, JPEG or WEBP |
| 429 | Rate limit reached |
| 500 | Unexpected server error (no details are shown) |
| 503 | The analysis service is unavailable. **No result was produced.** |

## Health

| Method and path | Auth | Response |
|---|---|---|
| `GET /api/health` | none | `{ status: "ok", service, database: "connected" \| "disconnected", analysis: "available" \| "unavailable", time }`. Always 200 while the backend runs. `analysis` is cached for 15 seconds. |

## Analysis — `/api/analyses`

Login is optional (guests can check). Rate limit: 20 per minute (screenshots: 10 per minute).

| Method and path | Body | Notes |
|---|---|---|
| `POST /api/analyses` | `{ text }` 1–5000 chars | Message check. |
| `POST /api/analyses/url` | `{ url, check_reputation? }` url 4–2048 chars | LinkShield. `check_reputation` must be the boolean `true` to send the link to Google Safe Browsing. |
| `POST /api/analyses/job` | `{ description, company_name?, job_title?, recruiter_email?, job_url? }` | JobGuard. Description 15–5000 chars. |
| `POST /api/analyses/qr` | form upload: `image`, `context_receive` (`"true"`/`"false"`) | PNG/JPEG/WEBP, max 5 MB. |
| `POST /api/analyses/screenshot` | form upload: `image` | OCR, English only. |
| `GET /api/analyses/mine` | – | **Login required.** Your saved summaries. |
| `DELETE /api/analyses/:id` | – | **Login required.** Delete one of yours. |
| `POST /api/analyses/:id/feedback` | `{ rating, note? }` rating: `helpful`, `too_cautious`, `missed_something`, `unclear`; note ≤ 500 | 10 per minute. Needs a saved result. |

A successful check returns `{ id, saved, risk_label, summary, categories, findings[], not_verified[], next_steps[], limitations, engine_version, ml_model, analyzed_at, ... }`.
`id` is `null` and `saved` is `false` when nothing was stored.

`risk_label` is one of: `flagged_unsafe` (listed by Google Safe Browsing), `high_concern`, `caution`, `no_significant_indicators` (**not** "safe"), `unable_to_determine`.

## Accounts — `/api/auth`

Rate limits: register, login, verify, reset and change password share 30 per 15 minutes. Email-sending routes: 5 per hour.

| Method and path | Auth | Body |
|---|---|---|
| `POST /api/auth/register` | – | `{ displayName, email, password }` (password 8–128, not common, not containing the email name). `409` if the email is already registered. |
| `POST /api/auth/login` | – | `{ email, password }`. 8 failures → locked 15 minutes. A locked account gets the same 401 answer as a wrong password. |
| `POST /api/auth/logout` | – | Clears the cookie. |
| `GET /api/auth/me` | optional | `{ user: {...} \| null }` |
| `POST /api/auth/verify-email` | – | `{ token }` (from the email link, valid 24 hours) |
| `POST /api/auth/resend-verification` | login | – |
| `POST /api/auth/forgot-password` | – | `{ email }`. Always the same answer, so it does not reveal whether an account exists. |
| `POST /api/auth/reset-password` | – | `{ token, password }` (token valid 1 hour) |
| `POST /api/auth/change-password` | login | `{ currentPassword, newPassword }` |
| `POST /api/auth/logout-all` | login | Signs out every device (raises the session version). |

## Your data — `/api/me` (login required)

| Method and path | Body | Notes |
|---|---|---|
| `GET /api/me/summary` | – | Dashboard counts (real data only). |
| `GET /api/me/preferences` | – | `{ preferences: { retentionDays, saveReports } }` |
| `PATCH /api/me/preferences` | `{ retentionDays?: 7\|30\|90, saveReports?: boolean }` | |
| `GET /api/me/export` | – | All your data as JSON. |
| `DELETE /api/me/reports` | – | Deletes all your saved summaries and feedback. |
| `DELETE /api/me` | `{ password }` | Deletes your account. 20 per 15 minutes. |

## Community Watch — `/api/community`

| Method and path | Auth | Body / query | Notes |
|---|---|---|---|
| `GET /api/community/recent?page=` | – | | Approved **link** reports only, written like `example[.]com`. 60/min. |
| `POST /api/community/lookup` | – | `{ type: url\|phone\|upi\|email, value }` | Says whether approved reports exist. Never returns other people's details. 30/min. |
| `GET /api/community/mine` | login | | Reports you made. |
| `POST /api/community/reports` | login + verified email | `{ category, type, value, description?, consent: true }` | Phones, UPI IDs and emails are stored only as a keyed hash plus a masked form. 20/hour. |
| `POST /api/community/reports/:id/dispute` | login + verified email | `{ reason }` (5–300 chars) | Ask for a correction or removal. |

`category`: `phishing_link`, `fake_job`, `impersonation`, `scam_message`, `scam_number`, `payment_request`.

## Administration — `/api/admin` (administrator only, 120 per minute)

Administrators are made only from the command line: `node backend/scripts/make-admin.js email`.

| Method and path | Body / query |
|---|---|
| `GET /api/admin/stats` | Real counts. |
| `GET /api/admin/queue?view=pending\|disputed\|reviewed` | Moderation queue. |
| `POST /api/admin/reports/:id/moderate` | `{ action: approve\|reject\|remove\|dismiss_disputes, note? }` |
| `GET /api/admin/audit` | Recent administrator actions. |

## AI service (internal only)

Only the backend may call these. Every route except health needs the header `X-Internal-Key: <AI_INTERNAL_KEY>`.

| Method and path | Body |
|---|---|
| `GET /api/v1/health` | Open. `{ status, service, time }` |
| `POST /api/v1/analyze/text` | `{ text }` 1–5000 |
| `POST /api/v1/analyze/url` | `{ url, check_reputation }` |
| `POST /api/v1/analyze/job-offer` | `{ description, company_name?, job_title?, recruiter_email?, job_url? }` |
| `POST /api/v1/analyze/qr` | form upload `image`, `context_receive` |
| `POST /api/v1/analyze/image` | form upload `image` (screenshot OCR) |

AI service errors:
- `401`: missing or wrong key.
- `503`: production with no key, or OCR unavailable.
- `413` / `415` / `400`: bad image.
- `422`: `{ detail: "The request was not valid.", fields: [{ field, problem }] }`. The submitted content is never echoed back.

`/docs`, `/redoc` and `/openapi.json` exist only when `APP_ENV` is not `production`.
