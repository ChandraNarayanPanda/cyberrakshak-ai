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
| `backend/` | Node.js + Express + Mongoose (MongoDB Atlas) | 5000 |
| `ai-service/` | Python FastAPI rule engines, QR (OpenCV), OCR (RapidOCR) | 8000 |

The browser talks only to the backend. Only the backend talks to the AI service, using a
private shared key (`AI_INTERNAL_KEY`, sent in the `X-Internal-Key` header).

## Setup on Windows (PowerShell)

Needs: Node.js 22 or newer, Python 3.13, Git, a MongoDB Atlas free cluster.

```powershell
cd C:\CyberRakshak\backend;   npm install
cd C:\CyberRakshak\frontend;  npm install
cd C:\CyberRakshak\ai-service
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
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
| backend/.env | `MONGODB_URI` | yes | Atlas connection string, database `cyberrakshak` |
| backend/.env | `JWT_SECRET` | yes | 32+ random characters, signs the login cookie |
| backend/.env | `COMMUNITY_HASH_KEY` | yes | 32+ random characters, hashes phone/UPI/email in community reports |
| backend/.env | `AI_INTERNAL_KEY` | yes (prod) | Shared key, **same value** as in ai-service/.env |
| backend/.env | `AI_SERVICE_URL` | no | Default `http://localhost:8000` |
| backend/.env | `CLIENT_ORIGIN` | no | Default `http://localhost:5173`. Exact site address, used by CORS and the CSRF check |
| backend/.env | `NODE_ENV` | no | `development` or `production` |
| backend/.env | `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | no (dev) | Real email. Empty in development: emails are printed in the backend terminal |
| ai-service/.env | `AI_INTERNAL_KEY` | yes (prod) | Same value as in backend/.env |
| ai-service/.env | `APP_ENV` | no | `production` turns off `/docs` and refuses all requests without a key |
| ai-service/.env | `GOOGLE_SAFE_BROWSING_KEY` | no | Optional link reputation check. Non-commercial use only |
| frontend/.env | `VITE_API_URL` | no | Default `http://localhost:5000` |

## Run

Open three PowerShell windows:

```powershell
cd C:\CyberRakshak\ai-service; .\.venv\Scripts\Activate.ps1; uvicorn app.main:app --port 8000
cd C:\CyberRakshak\backend;    npm run dev
cd C:\CyberRakshak\frontend;   npm run dev
```

Then open http://localhost:5173.

If the backend says **"MongoDB connection failed"**, open MongoDB Atlas → Network Access and add your current IP address.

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

## Deploy

Not written yet (planned in Step 28).
