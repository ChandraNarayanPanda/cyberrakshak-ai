# Deployment

> **Status: NOT DEPLOYED YET.** Everything below is prepared and tested locally (see "What was tested").
> Step 29 is the real deployment. Paste secrets only into the hosting dashboards, never into chat, code or Git.

## The plan

```
Browser ──https──> Vercel (frontend)  ──rewrite /api/*──>  Render: backend (Node)  ──X-Internal-Key──>  Render or Fly.io: AI service (Docker)
                                                                  │
                                                                  └──> MongoDB Atlas (database "cyberrakshak")
```

| Part | Host | Notes |
|---|---|---|
| Frontend | Vercel | Static build. `frontend/vercel.json` forwards `/api/*` to the backend, so the login cookie stays first-party. |
| Backend | Render, "Web Service" (Node) | `npm ci`, `npm start`, health check `/api/health`. |
| AI service | Render "Web Service" (Docker) **or** Fly.io | `ai-service/Dockerfile`. Needs about **1 GB RAM** (see measurements). |
| Database | MongoDB Atlas free cluster | 512 MB storage, **no backups** on the free tier. |
| Email | A transactional email provider with SMTP | Verified sender domain. Not a personal Gmail. |

### Free tiers: the honest version (check each provider's current pricing page)
- **Cold starts.** Free Render services go to sleep after a period without traffic. The first request after sleeping can take **about a minute**. The website shows "Checks are not available right now" until the services wake up, and it never shows a fake result meanwhile.
- **Memory.** Measured with the real image, limited to 1 GB RAM and 1 CPU:
  - idle with OCR models loaded: about **112 MiB**
  - peak during a screenshot check: about **535 MiB**

  A 512 MB plan is therefore **too small** for screenshot checks. Use a plan with **1 GB**. That usually means a small paid plan; free tiers rarely give 1 GB.
- **Speed.** On 1 CPU, one screenshot check took **about 21 seconds**. Message, link, job and QR checks take well under a second. Shared or half-CPU plans will be slower. The backend waits up to 60 seconds for a screenshot.
- **Image size:** about 730 MB. The first deploy takes a few minutes.

## Before you deploy (do these first)

1. **Change the MongoDB Atlas password** (Atlas → Database Access → your user → Edit → Edit Password). An old commit contains the previous one.
2. **Create a separate production database user** (Atlas → Database Access → Add New Database User):
   - Authentication: Password. Click **Autogenerate Secure Password** and keep it in a password manager.
   - Database User Privileges → **Specific Privileges** → `readWrite` on database `cyberrakshak` **only**.
   - Today the local user has `atlasAdmin`. `node backend/scripts/check-db.js` reports this as a FAIL.
3. **Network Access** (Atlas → Network Access). Free Render services have no fixed outgoing IP address, so Atlas must allow `0.0.0.0/0`. That is only acceptable with a strong, unique password and the least-privilege user from step 2. If you later get fixed outgoing IPs (paid plans), allow only those.
4. **Make new production secrets.** Never reuse development values. Run this three times and keep each result:
   ```powershell
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```
   You need one each for `JWT_SECRET`, `COMMUNITY_HASH_KEY` and `AI_INTERNAL_KEY`.
   **Important:** changing `COMMUNITY_HASH_KEY` later breaks matching for existing community reports. Choose it once.
5. **Email provider.** Create an account with a transactional email provider (for example Brevo, Resend, Mailgun or Postmark). Verify your sending domain by adding the DNS records they give you, and create SMTP credentials. You need host, port, user, password and a `MAIL_FROM` such as `CyberRakshak <no-reply@yourdomain>`.
6. **Push the code to GitHub** (a **private** repository is recommended). Do this only **after** step 1, because old commits contain the old password. GitHub Actions then runs `check-all` on every push (`.github/workflows/check.yml`).

## 1. AI service (Render, Docker)

1. Render → **New** → **Web Service** → connect your GitHub repository.
2. **Root Directory:** `ai-service`. **Language/Runtime:** Docker (Render finds the `Dockerfile`).
3. **Instance type:** one with **at least 1 GB RAM**.
4. **Health Check Path:** `/api/v1/health`.
5. **Environment variables:**

   | Name | Value |
   |---|---|
   | `AI_INTERNAL_KEY` | the new random key from step 4 |
   | `APP_ENV` | `production` (already set in the image; setting it again is fine) |
   | `GOOGLE_SAFE_BROWSING_KEY` | optional (see "Google API key" below) |

   Do **not** set `PORT`. Render provides it, and the image listens on it.
6. Deploy. When it is live, open `https://<ai-service>.onrender.com/api/v1/health`. **Expected:** `{"status":"ok",...}`.
7. Check that it refuses outsiders: open `https://<ai-service>.onrender.com/docs`. **Expected:** `401`, not the docs page.

*Fly.io instead:* `fly launch` inside `ai-service/`, choose 1 GB memory, set the secret with `fly secrets set AI_INTERNAL_KEY=...`, and use the health path `/api/v1/health`.

## 2. Backend (Render, Node)

1. Render → **New** → **Web Service** → same repository.
2. **Root Directory:** `backend`. **Runtime:** Node.
   - **Build Command:** `npm ci`
   - **Start Command:** `npm start`
3. **Health Check Path:** `/api/health`.
4. **Environment variables.** The server **refuses to start** if a required one is missing or weak, and the log names the variable (never its value):

   | Name | Value |
   |---|---|
   | `NODE_ENV` | `production` |
   | `MONGODB_URI` | the connection string of the **production** user from step 2, ending in `/cyberrakshak` |
   | `JWT_SECRET` | new random value |
   | `COMMUNITY_HASH_KEY` | new random value (different from `JWT_SECRET`) |
   | `AI_INTERNAL_KEY` | **the same value** as on the AI service |
   | `AI_SERVICE_URL` | `https://<ai-service>.onrender.com` |
   | `CLIENT_ORIGIN` | your exact Vercel address, for example `https://cyberrakshak.vercel.app` (https, no slash at the end) |
   | `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | from your email provider (`SMTP_SECURE=true` only if the provider says to use port 465) |
   | `TRUST_PROXY` | leave unset at first (default 1). See "Client IP addresses" below. |

5. Deploy. Open `https://<backend>.onrender.com/api/health`. **Expected:** `"database":"connected"` and `"analysis":"available"`.
6. If the deploy log shows `config_error`, fix the named variable and redeploy.

## 3. Frontend (Vercel)

1. In `frontend/vercel.json`, replace `https://REPLACE-WITH-YOUR-BACKEND.onrender.com` with your real backend address. Commit and push.
2. Vercel → **Add New** → **Project** → import the repository.
3. **Root Directory:** `frontend`. Framework: Vite (detected). **Do not set `VITE_API_URL`.** Without it, the site calls `/api/...` on its own address.
4. Deploy, then open the Vercel address.
   - **Expected:** the page loads, the status line says the checking service is online, and a message check works.
5. If Vercel gave a different address than the one you put in `CLIENT_ORIGIN`, update `CLIENT_ORIGIN` on the backend and redeploy it.

### Security headers
`vercel.json` sends: X-Frame-Options DENY, nosniff, a strict Referrer-Policy, a Permissions-Policy (camera, microphone and location off), COOP and HSTS.

The **Content-Security-Policy is in report-only mode first**. In a local production-like test, all 15 pages, the 3D hero and the PDF download caused **zero** violations. After a week live without problems, rename the header `Content-Security-Policy-Report-Only` to `Content-Security-Policy` to enforce it.

## Client IP addresses (rate limits): decide in Step 29

The backend counts rate limits per client IP. Requests pass through two proxies: Vercel's rewrite and then Render's load balancer.
- With `TRUST_PROXY=1` (the default), the backend may see a Vercel address instead of the real user. Different users could then share one limit.
- With `TRUST_PROXY=2`, it sees the user's address as reported by Vercel. But someone calling the Render address directly could fake their IP and get around the limit.

**NOT TESTED** (needs the real hosts). In Step 29, check which addresses arrive, then choose. Never set `TRUST_PROXY` to `true`; the server refuses that.

## Google API key (optional Safe Browsing check)
- **Non-commercial use only.** A commercial launch must switch to **Google Web Risk**.
- In Google Cloud Console → Credentials → your key:
  - **API restrictions:** Safe Browsing API **only**.
  - Application restrictions: IP addresses are not usable without a fixed outgoing IP, so keep the key **server-side only**. It is only ever in the AI service's environment, never in the frontend.
- Set a low daily quota in Google Cloud.

## Checks you can run yourself

```powershell
cd C:\CyberRakshak; node scripts/check-all.js         # everything, including pip-audit and npm audit
cd C:\CyberRakshak\backend; node scripts/check-db.js  # indexes, TTL, database user rights (read-only)
cd C:\CyberRakshak\ai-service; docker build -t cyberrakshak-ai .   # the production image
```

## What was tested locally (Step 28)
- **Production config check:** a missing or weak `JWT_SECRET`, `COMMUNITY_HASH_KEY`, `AI_INTERNAL_KEY`, `CLIENT_ORIGIN`, `MONGODB_URI`, `AI_SERVICE_URL` or email setting stops the server, and the log never contains a value. The login cookie is Secure, HttpOnly and SameSite=Lax in production.
- **The Docker image** (1 GB RAM, 1 CPU limit):
  - healthy; runs as a non-root user, and its code is read-only
  - `/docs` returns 401
  - no key → 401; with no key configured → 503 (health stays 200)
  - text, QR (OpenCV) and screenshot (OCR) checks work, with no out-of-memory kills
- **A local stand-in for Vercel** (`vercel.json` rules) with the real backend and the AI service:
  - SPA fallback works, and `/api` is forwarded
  - all security headers are present
  - zero CSP violations
  - the login cookie is first-party and HttpOnly
  - a foreign Origin gets 403
  - register → me → delete account all work through the rewrite
- **GitHub Actions steps** were run inside a clean Linux container (Node 22, Python 3.13), and `check-all` passed.

NOT TESTED: the real Vercel, Render, Fly.io and Atlas production setup, real email delivery, cold-start times, and the `TRUST_PROXY` choice. These happen in Step 29.

## Updating later
- **Python packages:** edit `ai-service/requirements.in`, then regenerate the hashed `requirements.txt` with the `docker run ... pip-compile` command written at the top of `requirements.in`. Run the tests and `check-all`.
- **Docker base image:** update the `@sha256:` digest in the `Dockerfile` every few months to get security fixes.
