# STATUS

Last updated: 2026-12-03. Honest list. "Tested" means an automated test or a manual run was done.

## Implemented

- Text, link (LinkShield), job offer (JobGuard), QR and screenshot (OCR, English only) analyzers. **Rule-based only. No ML model.** Tested by the AI service pytest suite.
- Risk labels: `flagged_unsafe`, `high_concern`, `caution`, `no_significant_indicators` (never "safe"), `unable_to_determine`.
- Accounts: register, login, logout, HTTP-only cookie, bcrypt, email verification, password reset, lockout, password policy, change password, sign out everywhere.
- Privacy Center, My Reports, Dashboard, PDF download, feedback, Cyber Awareness Hub and quiz, Emergency Response Center, Community Watch with moderation, Admin dashboard, rule-based Rakshak chatbot.
- Private shared key between backend and AI service (`AI_INTERNAL_KEY`). AI service answers 401 without it; in production with no key it refuses everything; `/docs` is off in production. Tested (pytest + manual run).
- Backend: request IDs, JSON logs without bodies/query strings/secrets, safe error handler. Tested (backend tests).
- `scripts/check-secrets.js` and `scripts/check-all.js`.

## Partial

- Backend tests (38) cover health, headers, CSRF, error handling, the AI client, analysis validation and utilities. **Routes that need the database (register, login, community, admin) have no automated tests yet.**
- Frontend lint does not run: `typescript-eslint` does not support TypeScript 7 yet.
- `pip-audit` is not installed, so Python packages are not audited yet.
- Python `requirements.txt` is not pinned to exact versions (planned in Step 28).

## Waiting for credentials or your action

- **Rotate the MongoDB Atlas password.** An old version of `backend/.env.example` contained the real database password. It is still in old Git commits (never pushed, no remote).
- Real email sending (SMTP provider with a verified sender).
- Google Safe Browsing key (optional, non-commercial only).

## Not built yet

- Step 26: Privacy Policy, Terms, error pages, error boundary, FAQ, accessibility and mobile pass.
- Step 27: evaluation suite and full documentation.
- Step 28: deployment preparation. Step 29: go live.
- Machine-learning model, browser extension, audio analyzer, Hindi/Odia support.
