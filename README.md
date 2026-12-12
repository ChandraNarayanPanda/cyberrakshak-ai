# CyberRakshak AI

**Your Guardian in the Digital World.** Live: https://cyberrakshak-ai-six.vercel.app

Students and young people in India lose money every day to fake KYC alerts, job offers that ask for a
"registration fee", QR codes that "send" money, and "digital arrest" calls. Most people cannot tell in time.

CyberRakshak AI checks the suspicious thing, shows the **exact words or link parts** that look wrong,
and says what to do next. If money is already lost, it guides the victim to the helpline **1930** and
**cybercrime.gov.in**.

> The checks are **rule-based**. There is no trained machine-learning model.
> "No significant indicators found" never means "safe".

## What it does

| Tool | What you get |
|---|---|
| Scam Detection | Warning signs in an SMS, email or WhatsApp message, with evidence |
| LinkShield | Lookalike brands, short links, IP addresses and other tricks. The link is never opened |
| JobGuard AI | Checks an offer's wording, recruiter email and link, plus a checklist to verify the company |
| QR Safety Checker | Reads a QR code from the camera or a photo and shows what it really does |
| Screenshot Analyzer | Reads the text in a chat screenshot (OCR), hides sensitive numbers, then checks it |
| Scam Watch | Checks phone numbers, UPI IDs, emails and websites, keeps a watchlist, drafts a complaint |
| Emergency, Awareness Hub, Quiz, Rakshak chat | Step-by-step help, 8 guides, a safety quiz and a built-in guide |
| Dashboard, My Reports, Privacy Center | Private history that deletes itself, backup and restore, PDF reports |

## How it works

Everything runs in the browser. Messages, images and links are never uploaded, and the site makes no
requests to other servers.

```
frontend/src
  engine/    the scam checks: pure functions, no browser code
  media/     reads QR codes (jsQR) and screenshot text (Tesseract) on the device
  store/     accounts, reports, watchlist and settings in localStorage
  services/  api.ts: run a check and save its summary
  pages/, components/, layouts/   React + TypeScript + Tailwind
```

- **One sign is not enough.** Each sign is high, medium or low. "High concern" needs at least two signs.
- **Accounts** exist only in the browser where they were made. Passwords and recovery codes are stored as
  PBKDF2 hashes, and 8 wrong tries lock the account for 15 minutes. This separates people who share a
  browser; it does not encrypt their data.
- **Privacy:** only a short summary of each result is saved, for 7, 30 or 90 days. Long numbers are masked.
- **Security:** `frontend/vercel.json` sets a strict Content-Security-Policy and other security headers.

An earlier version had a Node.js backend and a Python analysis service. They are in the Git history
(commit `7197ce8`). The engine was ported from that service, and `tests/engine.parity.test.ts` checks that
the original rules still give the same answers.

## Run it

Needs Node.js 22 or newer.

```powershell
cd frontend
npm install
npm run dev      # http://localhost:5173
```

```powershell
npm test         # engine, storage and accounts
npm run lint
npm run build
node ../scripts/check-secrets.js   # before every commit
```

Vercel builds and publishes every push to `main` (root directory `frontend`, no environment variables).

## Limits

- English only. Text mostly in another script gives "Unable to determine", never a calm result.
- The rules can miss scams and can warn about honest messages, such as recruiters who use Gmail. The test
  messages are made up, and the rules were tuned on them, so the test results are **not** real-world accuracy.
- Links are not looked up in threat databases. A report links to Google Safe Browsing for a second opinion.

## License

See [LICENSE](LICENSE).
