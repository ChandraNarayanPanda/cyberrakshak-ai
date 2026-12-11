# Deployment (beginner guide)

> Paste secrets only into the hosting dashboards. Never into chat, code or Git.

## What goes where (all free tiers)

| Part | Host | Why |
|---|---|---|
| Website (React) | **Vercel** | Static site. `frontend/vercel.json` forwards `/api/*` to the backend, so the login cookie stays on your own site. |
| Backend (Node.js) | **Render** free web service | Vercel cannot run a long-running Express server with in-memory rate limits. |
| AI service (Python, Docker) | **Render** free web service | Too big for Vercel (OpenCV + OCR models; image about 730 MB). Measured peak memory **407 MiB**, so the free 512 MB plan works. |
| Database | **Supabase** free project | Hosted PostgreSQL. 500 MB storage. Paused after 7 days without activity (one click to restore). |
| Email | A transactional email provider (Brevo, Resend, Mailgun, Postmark...) | Sign-up verification and password-reset emails. Required in production. |

**Free-tier limits (check each provider's current pricing page):**
- Free Render services **sleep** after about 15 minutes without visitors. The first visit afterwards takes **about a minute** to wake up. Meanwhile the site says "Checks are not available right now". It never shows a fake result.
- A screenshot check takes about **12–17 seconds** on 1 CPU (measured). Other checks take under a second.

`render.yaml` sets up both Render services in one go ("Blueprint"), and copies the shared `AI_INTERNAL_KEY` between them automatically.

---

## Step 1: Make the code safe to push, then push to GitHub
1. If you ever used MongoDB Atlas for this project: **delete that database user** (Atlas → Database Access), or the whole cluster. The project no longer uses it, and an old commit contained its password.
2. Run the checks:
   ```powershell
   cd C:\CyberRakshak; node scripts/check-all.js
   node scripts/check-secrets.js --history
   ```
   Expected: `FAIL 0`, and "nothing found" for both the files and the history.
3. On github.com: **New repository** → name `cyberrakshak` → **Private** → do not add a README → **Create**.
4. Push (replace `YOUR-NAME`):
   ```powershell
   cd C:\CyberRakshak
   git remote add origin https://github.com/YOUR-NAME/cyberrakshak.git
   git push -u origin main
   ```
5. On GitHub, open the **Actions** tab. The `check-all` workflow should finish with a green tick (about 5–10 minutes).

## Step 2: Database (Supabase)
1. supabase.com → sign in → **New project**.
   - Name: `cyberrakshak`. Region: **Mumbai (ap-south-1)** if offered, or the nearest to India.
   - **Database password:** click **Generate a password** and save it in a password manager. You need it in step 3.
   - Wait about 2 minutes while the project is created.
2. You do **not** create any tables. The backend creates them itself, in a private schema
   `cyberrakshak`, the first time it starts. Supabase's automatic API cannot reach that schema,
   and row-level security is switched on for every table, so the project's public keys
   ("anon", "service_role") are never needed and must not be pasted anywhere.
3. Click **Connect** (top of the project page) → **Connection string** → choose the **Session pooler**.
   (Not "Direct connection": that one is IPv6-only, and Render cannot reach it.)
   - It looks like:
     `postgresql://postgres.abcdefghijkl:[YOUR-PASSWORD]@aws-0-ap-south-1.pooler.supabase.com:5432/postgres`
   - Replace `[YOUR-PASSWORD]` (including the brackets) with the password from step 1.
     If the password has special characters (`@ : / # ? %`), URL-encode them, or generate a new password with only letters and digits.
   - Keep it private. You will paste it into Render in Step 3.
4. Recommended: **Project Settings → Database → SSL Configuration → Download certificate.**
   Open the file in Notepad and copy all of it. It goes into `DATABASE_CA_CERT` on Render, so the
   backend checks that it is really talking to your database. Without it the connection is still
   encrypted, and the backend log shows a warning.
   NOT TESTED against a real Supabase project: if the backend log shows a certificate error
   (`database_connection_failed` with "certificate" or "self-signed" in it), delete
   `DATABASE_CA_CERT` on Render and redeploy.
5. Free-plan limits: 500 MB storage. A free project is **paused after 7 days without any database
   activity**; restore it with one click in the dashboard. Free projects have no downloadable backups.

## Step 3: Backend + AI service (Render Blueprint)
1. render.com → sign in with GitHub → **New** → **Blueprint** → choose your `cyberrakshak` repository.
2. Render reads `render.yaml` and shows two services: `cyberrakshak-ai` and `cyberrakshak-backend`. It asks for these values:

   | Variable | What to paste |
   |---|---|
   | `DATABASE_URL` | the Supabase Session pooler connection string from Step 2, password filled in |
   | `DATABASE_CA_CERT` | the certificate text from Step 2.4 (optional, recommended) |
   | `AI_SERVICE_URL` | `https://cyberrakshak-ai.onrender.com` (if Render shows a different address for the AI service, use that) |
   | `CLIENT_ORIGIN` | your Vercel address, for example `https://cyberrakshak.vercel.app`. If you don't know it yet, enter this guess and correct it after Step 4 |
   | `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | from your email provider (verified sender domain) |
   | `GOOGLE_SAFE_BROWSING_KEY` | leave empty (optional, non-commercial use only) |

   `JWT_SECRET`, `COMMUNITY_HASH_KEY` and `AI_INTERNAL_KEY` are **generated by Render**. You don't type them.
3. Click **Apply**. The first build takes about 5–10 minutes (the AI image is large).
4. Check:
   - `https://cyberrakshak-ai.onrender.com/api/v1/health` → `{"status":"ok",...}`
   - `https://cyberrakshak-backend.onrender.com/api/health` → `"database":"connected"` and `"analysis":"available"`
   - If the backend log says `config_error`, it names the missing or weak variable. Fix it under **Environment**, then redeploy.

## Step 4: Website (Vercel)
1. If Render gave your backend a different address than `https://cyberrakshak-backend.onrender.com`, change that address in `frontend/vercel.json`, commit and push.
2. vercel.com → sign in with GitHub → **Add New** → **Project** → import `cyberrakshak`.
3. **Root Directory:** `frontend`. Framework: Vite (detected automatically). **Do not add `VITE_API_URL`.**
4. Click **Deploy**. You get an address like `https://cyberrakshak.vercel.app`. **This is your live link.**
5. If it differs from the `CLIENT_ORIGIN` you entered on Render, update `CLIENT_ORIGIN` on the backend (Render → cyberrakshak-backend → Environment) and save. Render redeploys automatically.

## Step 5: Prove it works
```powershell
cd C:\CyberRakshak
node scripts/smoke-test.js --site https://YOUR-SITE.vercel.app --ai https://cyberrakshak-ai.onrender.com --email you+smoke@gmail.com
```
It checks:
- health, HTTPS and the security headers
- a message check
- sign-up and the login cookie flags, using a throwaway account that it then deletes
- that a request from another website is blocked (CSRF)
- that the AI service refuses calls without the key, and `/docs` is not public

Expected: `0 failed`. The first run may wait up to 3 minutes while Render wakes up.

Then, in the browser: sign up with your real email, click the verification link, and run a check.

Make yourself admin: connect locally with the production `DATABASE_URL`, without saving it to a file:
```powershell
cd C:\CyberRakshak\backend
$env:DATABASE_URL = 'paste-the-supabase-string-here'; node scripts/make-admin.js you@email.com; Remove-Item Env:DATABASE_URL
```

## After launch
- **Content-Security-Policy:** after a week without problems, rename the header `Content-Security-Policy-Report-Only` to `Content-Security-Policy` in `frontend/vercel.json`.
- **Rate limits and client IPs:** the backend is behind two proxies (Vercel, then Render). With the default `TRUST_PROXY=1` some users may share a rate limit. `TRUST_PROXY=2` sees real user IPs, but lets people who call the Render address directly fake theirs. NOT TESTED on the real hosts. Watch for "Too many requests" complaints.
- **Legal pages:** fill in the placeholders at the top of `frontend/src/legal/LegalPage.tsx` (operator, contact, grievance contact), and name Vercel, Render, Supabase and your email provider in the Privacy Policy. Have a qualified person review both pages.
- **Google Safe Browsing (optional):** non-commercial use only; a commercial launch needs Google Web Risk. Restrict the key to the Safe Browsing API only, and keep it only on the AI service.
- **Updates:** Python packages are edited in `ai-service/requirements.in`, then the hashed `requirements.txt` is regenerated (the command is at the top of `requirements.in`). Update the Docker base image digest in `ai-service/Dockerfile` every few months.

## What was tested before deployment (locally)
- `check-all`: 10 PASS, 0 FAIL, 0 WARN, 0 SKIP, on Windows and in a clean Linux container (the same steps as GitHub Actions).
- **The AI Docker image with 512 MB RAM:** 5 screenshot checks in a row, peak 407 MiB, no crash; 401 without the key; `/docs` off.
- **`scripts/smoke-test.js` against a local stand-in for Vercel:** 21 passed. The only failure was "HTTPS" (expected on a local http address).
- **A browser sweep of 22 pages,** including sign-up, an analysis, the dashboard and account deletion: 0 errors.

**NOT TESTED** (needs your accounts): the real Render, Vercel and Supabase setup, real email delivery, cold-start times, and `render.yaml` itself (Render validates it when you apply the Blueprint).
