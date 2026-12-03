# Deployment

> **Status: NOT DEPLOYED.** This is the plan. Step 28 will turn it into click-by-click instructions and add the missing code (`trust proxy`, production env checks, `vercel.json`, Dockerfile, GitHub Actions).

## Planned setup

| Part | Host | Why | Free-tier limits (check the provider's current page) |
|---|---|---|---|
| Frontend | Vercel | static React build, easy HTTPS | generous for a student project |
| Backend | Render (Node web service) | simple Node hosting | free services **sleep when idle**; the first request after sleeping can take about a minute (cold start) |
| AI service | Render or Fly.io, as a Docker container | needs OpenCV + ONNX Runtime | needs about **1 GB RAM**; most free tiers offer less, so a small paid plan may be needed. Cold starts also load the OCR model |
| Database | MongoDB Atlas free cluster | already in use | 512 MB storage, **no backups** |
| Email | a provider with a verified sender or domain | verification and reset emails | not a personal Gmail |

The website will call the backend through a `/api` rewrite on Vercel. That keeps the login cookie first-party and the CSRF Origin check simple.

## Must be done before going live (Step 28)

- [ ] Rotate the Atlas password (it is in old Git history). Create a separate production database user with `readWrite` on `cyberrakshak` only.
- [ ] New production secrets: `JWT_SECRET`, `COMMUNITY_HASH_KEY`, `AI_INTERNAL_KEY` (never reuse development values).
- [ ] Backend: `app.set('trust proxy', 1)`, fail-fast check of required production variables, exact `CLIENT_ORIGIN`.
- [ ] AI service: Dockerfile (slim Python, non-root user, health check, listens on `$PORT`), pinned requirements, `APP_ENV=production`.
- [ ] Frontend: `vercel.json` (SPA fallback, `/api` rewrite, security headers, CSP report-only).
- [ ] GitHub Actions running `node scripts/check-all.js`.
- [ ] Fill in the legal-page placeholders and get them reviewed.
- [ ] Google API key restrictions. Repeat: Safe Browsing is for **non-commercial** use only.

## Environment variables

See the table in the [README](../README.md#environment-variables). Production values are pasted into the hosting dashboards by the owner, never into chat, code or Git.
