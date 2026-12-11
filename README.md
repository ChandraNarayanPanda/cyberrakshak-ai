# CyberRakshak AI

**Your Guardian in the Digital World.**

CyberRakshak AI is a scam-protection web app for students and young people in India.
It checks suspicious messages, links, job offers, QR codes and screenshots, shows the
evidence behind every warning, and guides victims (helpline **1930**, **cybercrime.gov.in**).

> The analyzers are **rule-based**. There is no trained machine-learning model yet.
> "No significant indicators found" never means "safe".

See [STATUS.md](STATUS.md) for what is finished and what is not.

## Parts

| Folder | What it is | Port |
|---|---|---|
| `frontend/` | React + TypeScript + Vite + Tailwind v4 | 5173 |
| `backend/` | Node.js + Express + PostgreSQL (`pg`; Supabase in production) | 5000 |
| `ai-service/` | Python FastAPI rule engines, QR (OpenCV), OCR (RapidOCR) | 8000 |

The browser talks only to the backend. Only the backend talks to the AI service, using a
private shared key (`AI_INTERNAL_KEY`, sent in the `X-Internal-Key` header).

## Setup on Windows (PowerShell)

Needs: Node.js 22 or newer, Python 3.13, Git. A Supabase project is only needed for production.

### Database for development (local PostgreSQL, no Docker)

```powershell
cd C:\CyberRakshak\backend; npm run db:local
```

This runs a real PostgreSQL engine (PGlite) inside Node. In `backend/.env` set `DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:54329/postgres` and `DATABASE_POOL_MAX=1`. It only listens on this computer. The data stays in `backend/.local-db/` across restarts. The backend creates the tables itself on start. `scripts/start-all.ps1` starts the local database automatically when `backend/.env` points to it.

```powershell
cd C:\CyberRakshak\backend;   npm install
cd C:\CyberRakshak\frontend;  npm install
cd C:\CyberRakshak\ai-service
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install --no-deps --require-hashes -r requirements.txt
.\.venv\Scripts\python.exe -m pip install -r requirements-dev.txt   # tests and audits
```

Copy each example file and fill in your own values. Never commit the real `.env` files.

```powershell
Copy-Item C:\CyberRakshak\backend\.env.example    C:\CyberRakshak\backend\.env
Copy-Item C:\CyberRakshak\ai-service\.env.example C:\CyberRakshak\ai-service\.env
Copy-Item C:\CyberRakshak\frontend\.env.example   C:\CyberRakshak\frontend\.env
```

Make a random key (run it once per key):

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### Environment variables

| File | Variable | Required | Meaning |
|---|---|---|---|
| backend/.env | `DATABASE_URL` | yes | Development: `postgresql://postgres:postgres@127.0.0.1:54329/postgres` (`npm run db:local`). Production: Supabase **Session pooler** connection string |
| backend/.env | `DATABASE_POOL_MAX` | dev only | `1` for the local database. Leave unset in production (default 5) |
| backend/.env | `DATABASE_CA_CERT` | recommended in production | Supabase CA certificate (PEM), so the database certificate is verified |
| backend/.env | `JWT_SECRET` | yes | 32+ random characters, signs the login cookie |
| backend/.env | `COMMUNITY_HASH_KEY` | yes | 32+ random characters, hashes phone/UPI/email in community reports |
| backend/.env | `AI_INTERNAL_KEY` | yes (prod) | Shared key, **same value** as in ai-service/.env |
| backend/.env | `AI_SERVICE_URL` | no | Default `http://localhost:8000` |
| backend/.env | `CLIENT_ORIGIN` | no | Default `http://localhost:5173`. Exact site address, used by CORS and the CSRF check |
| backend/.env | `NODE_ENV` | no | `development` or `production`. In production the server refuses to start with missing or weak settings |
| backend/.env | `TRUST_PROXY` | no | Number of proxies in front of the backend (default 1 in production). See docs/deployment.md |
| backend/.env | `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | no (dev) | Real email. Empty in development: emails are printed in the backend terminal |
| ai-service/.env | `AI_INTERNAL_KEY` | yes (prod) | Same value as in backend/.env |
| ai-service/.env | `APP_ENV` | no | `production` turns off `/docs` and refuses all requests without a key |
| ai-service/.env | `GOOGLE_SAFE_BROWSING_KEY` | no | Optional link reputation check. Non-commercial use only |
| frontend/.env | `VITE_API_URL` | no | Default `http://localhost:5000` |

## Run

Open three PowerShell windows:

```powershell
cd C:\CyberRakshak\ai-service; .\.venv\Scripts\Activate.ps1; uvicorn app.main:app --port 8000
cd C:\CyberRakshak\backend;    npm run dev        # restarts by itself when you save a file (node --watch)
cd C:\CyberRakshak\frontend;   npm run dev
```

Then open http://localhost:5173.

If the backend says **`database_connection_failed`**:
- Local database: start it with `npm run db:local` in `backend/`.
- Supabase: use the **Session pooler** string (not "Direct connection"), check the password, and restore the project in the dashboard if it was paused.

Make an admin (command line only): `node backend/scripts/make-admin.js you@example.com`

## Test

```powershell
cd C:\CyberRakshak
node scripts/check-all.js              # everything: secrets, tests, build, lint, audits
node scripts/check-all.js --no-audit   # without the internet-based audits
node scripts/check-secrets.js          # before every commit
node scripts/check-secrets.js --history  # also scans old commits
```

Backend tests only: `cd backend; npm test`. AI tests only: `cd ai-service; .\.venv\Scripts\python.exe -m pytest -q`.

What `check-all` runs:

| Check | What it proves |
|---|---|
| Secret scan | no passwords or keys in files Git would commit |
| Backend tests | health, headers, CSRF, error handling, AI client, validation, no fetching of submitted links |
| AI service tests | every analyzer, the shared key, the example on the landing page |
| Untrusted-input tests | prompt injection, no network calls, nothing executed, huge and odd input |
| Evaluation suite | `docs/model-evaluation.md` matches the current engine |
| Frontend build | TypeScript check and production build |
| Lint, npm audit, pip-audit | code style and known package vulnerabilities |

### Evaluation (synthetic data)

```powershell
cd C:\CyberRakshak\ai-service
.\.venv\Scripts\python.exe -m evaluation.run          # print results, rewrite docs/model-evaluation.md
.\.venv\Scripts\python.exe -m evaluation.run --check  # only check the file is up to date
```

Results on synthetic data are **not** real-world accuracy. See [docs/model-evaluation.md](docs/model-evaluation.md).

After changing the rules, also run `.\.venv\Scripts\python.exe -m tools.make_examples` (the landing-page example).

## Documentation

- [docs/architecture.md](docs/architecture.md): how the parts fit together (diagram)
- [docs/api.md](docs/api.md): every endpoint, login, errors
- [docs/security.md](docs/security.md): threats, controls and known gaps
- [docs/privacy.md](docs/privacy.md): what is stored, for how long, third parties
- [docs/model-evaluation.md](docs/model-evaluation.md): honest evaluation of the rule engines
- [docs/deployment.md](docs/deployment.md): hosting plan (not deployed yet)
- [STATUS.md](STATUS.md): what is done, partial, waiting, not built

## Deploy

Ready to deploy, all on free tiers: **website on Vercel**, **backend and AI service on Render**, **database on Supabase (PostgreSQL)**. Vercel cannot run the backend server or the AI service (the AI image with OpenCV and OCR models is about 730 MB).

Follow [docs/deployment.md](docs/deployment.md): GitHub → Supabase → Render (one-click Blueprint) → Vercel → smoke test.

- `render.yaml`: Render Blueprint for the backend and the AI service (generates the secrets and shares the AI key).
- `scripts/smoke-test.js`: checks the live site from outside (health, HTTPS, headers, a check, sign-up and cookie, CSRF, AI service locked).
- `frontend/vercel.json`: SPA fallback, `/api` rewrite to the backend, security headers.
- `ai-service/Dockerfile`: production image (non-root, health check, pinned and hashed packages).
- `.github/workflows/check.yml`: runs `check-all` and builds the image on every push.
- `node backend/scripts/check-db.js`: read-only check of the tables, indexes, row-level security, TLS, and that Supabase's API roles cannot read the data.
