# Architecture

CyberRakshak AI has three programs and one database.

```mermaid
flowchart LR
    U["Browser<br/>(React app)"] -- "HTTPS + login cookie<br/>/api/*" --> B["Backend<br/>Node.js + Express<br/>port 5000"]
    B -- "X-Internal-Key<br/>private shared key" --> A["AI service<br/>Python FastAPI<br/>port 8000"]
    B -- "pg (TLS)" --> D[("Supabase PostgreSQL<br/>schema: cyberrakshak")]
    B -. "verification and reset emails<br/>(SMTP, optional)" .-> M["Email provider"]
    A -. "only if the user ticks the box<br/>link address only" .-> G["Google Safe Browsing"]
```

Plain-text version of the same picture:

```
Browser ──/api/*──> Backend (Express, :5000) ──X-Internal-Key──> AI service (FastAPI, :8000)
                         │                                              │
                         ├──> Supabase PostgreSQL (schema "cyberrakshak") └──(opt-in)──> Google Safe Browsing
                         └──> Email provider (SMTP, optional)
```

## Who talks to whom

| From | To | What | Notes |
|---|---|---|---|
| Browser | Backend | JSON and image uploads under `/api` | Login is an HttpOnly cookie `cr_token`. CORS allows only `CLIENT_ORIGIN`. |
| Backend | AI service | The content to check | Sends `X-Internal-Key`. The AI service answers 401 without it. |
| Backend | Supabase (PostgreSQL) | Accounts, result summaries, feedback, community reports, tokens, audit log | Never the full message or image. See [privacy.md](privacy.md). |
| Backend | Email provider | Verification and reset emails | In development with no SMTP settings, emails are printed in the backend terminal instead. |
| AI service | Google Safe Browsing | One link address | Only when the user ticks the box **and** `GOOGLE_SAFE_BROWSING_KEY` is set. |
| Anything | Submitted links | **Nothing** | Links are never opened. Tests block all network access during analysis. |

The browser never talks to the AI service or the database directly.

## Inside each program

### Frontend (`frontend/`)
- React 19 + TypeScript + Vite + Tailwind v4. Routes are in `src/App.tsx`, the layout in `src/layouts/MainLayout.tsx`.
- `src/services/api.ts` holds every call to the backend.
- `src/context/ServiceStatusContext.tsx` checks `/api/health` and shows a banner when checks cannot run.
- Home hero (`src/hero/`): a Three.js scene (`shieldScene.ts`) loaded with a dynamic import after the text renders. Static SVG fallback (`ShieldFallback.tsx`) when WebGL 2 is missing; a still frame when the user prefers reduced motion; the render loop pauses when the hero is off-screen or the tab is hidden. Fonts (Inter, Orbitron) are self-hosted.
- Runs entirely in the browser: the Rakshak chatbot (`src/chatbot/knowledge.ts`, fixed answers, not a language model), the quiz, the Emergency checklists and PDF creation (jsPDF).

### Backend (`backend/`)
- `src/app.js`: middleware order: request ID, access log, helmet, CORS, JSON body limit (100 kB), cookies, CSRF Origin check, routes, 404, error handler.
- `src/routes/*`: endpoints and rate limits. `src/controllers/*`: the logic. `src/models/*`: database shapes.
- `src/services/aiClient.js`: the only code that calls the AI service. `src/services/mailer.js`: email.
- `src/middleware/upload.js`: images are kept in memory only, max 5 MB, type checked from the file's bytes.

### AI service (`ai-service/`)
- `app/main.py`: FastAPI app. `app/security.py`: the shared-key check.
- `app/services/`: the engines.
  - `text_analyzer.py` (rules-0.1.0): messages, plus every link inside them.
  - `url_analyzer.py` (url-rules-0.1.0): LinkShield. Reads the address text only.
  - `job_analyzer.py` (job-rules-0.1.0): JobGuard.
  - `qr_analyzer.py`: decodes QR codes with OpenCV, parses UPI.
  - `screenshot_analyzer.py` + `ocr_engine.py`: RapidOCR (English), then `redact.py` hides card, Aadhaar, PAN, OTP and phone numbers, then the text engine.
  - `normalize.py`: undoes hidden-character tricks before the rules run. `language.py`: returns "unable to determine" for text mostly in a script the rules cannot read.
  - `threat_intel.py` + `url_check.py`: the optional Google Safe Browsing check.
- There is **no machine-learning model**. Every result says `ml_model: "not trained yet"`.

## A check, step by step

1. The user pastes a message on `/analyze`. The browser sends `POST /api/analyses` with `{ text }`.
2. The backend checks the length (1 to 5000 characters) and the rate limit, and reads the login cookie if there is one.
3. The backend calls `POST /api/v1/analyze/text` on the AI service with the shared key.
4. The AI service normalizes the text, runs the rules, checks links found in the text (without opening them) and returns a label, evidence and next steps.
5. The backend saves a short summary (unless the user turned saving off), with an expiry date. The backend deletes expired rows every hour (and never shows an expired one).
6. The browser shows the result and moves focus to it.
7. If the AI service fails or is down, the backend answers 503. The browser shows "no result, do not assume it is safe". It never shows a result.

## Where tests live

| What | Where | Run by `scripts/check-all.js` |
|---|---|---|
| Backend (node:test) | `backend/tests/` | yes |
| AI service (pytest) | `ai-service/tests/` | yes |
| Untrusted input (injection, no network, huge/odd input) | `ai-service/tests/test_untrusted_input.py` | yes (also listed separately) |
| Synthetic evaluation | `ai-service/evaluation/` → `docs/model-evaluation.md` | yes (`--check`) |
| Secret scan | `scripts/check-secrets.js` | yes |
