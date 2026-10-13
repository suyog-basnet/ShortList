# Shortlist — AI Resume Analyzer & ATS Career Assistant

Upload a resume (PDF, scanned PDFs are OCR'd), get an AI quality review and ATS score, compare it against a job description, and generate bullet rewrites, interview questions, a cover letter and career advice. All results are saved so you can track score history over time.

**Stack**: React + TypeScript + Vite (frontend) · NestJS + TypeORM + PostgreSQL (backend) · Google Gemini (LLM) · poppler + tesseract (OCR).

## Structure

```
.
├── frontend/          # React app (talks to the real API; e2e/ has a browser test)
├── backend/           # NestJS API  (test/ has a smoke test + fake Gemini server)
├── docker/            # Dockerfiles, nginx config, postgres init
├── docker-compose.yml
└── .env.example
```

## Quick start (Docker)

```bash
cp .env.example .env
# edit .env: set DATABASE_PASSWORD, JWT_ACCESS_SECRET, JWT_REFRESH_SECRET (openssl rand -hex 32 each)
# and GEMINI_API_KEY (https://aistudio.google.com/apikey)
docker compose up --build
```
App at http://localhost:8080 (nginx serves the UI and proxies `/api/` to the backend). The database schema is
created automatically by migrations on first boot. Compose refuses to start if required secrets are missing, and the
backend refuses to start in production with placeholder secrets.

## Local development (no Docker)

Prereqs: Node 20+, PostgreSQL 14+. For OCR of scanned PDFs: `poppler-utils` and `tesseract-ocr` on your PATH (optional).

```bash
# backend
cd backend && npm install
cp .env.example .env        # set DB credentials, GEMINI_API_KEY
createdb ai_resume_analyzer
npm run start:dev           # migrations run automatically; Swagger at http://localhost:3000/api/docs

# frontend (another terminal)
cd frontend && npm install && cp .env.example .env && npm run dev     # http://localhost:5173
```

Without `GEMINI_API_KEY` everything except the AI features works; AI endpoints return `503` with a clear message and
`GET /health` reports `aiProvider: not_configured`. Check `GEMINI_MODEL` against Google's current model list — model
names change over time (older ones return 404 "no longer available").

AI tuning (all optional, in `backend/.env`): `GEMINI_THINKING_LEVEL` (default `low`; set empty for models without thinking config),
`GEMINI_FALLBACK_MODEL` (used when the primary is overloaded), `GEMINI_TIMEOUT_MS` (per attempt, 40s) and
`GEMINI_TOTAL_TIMEOUT_MS` (whole call incl. retries, 80s).

## Tests

| What | Command | Notes |
|---|---|---|
| Backend unit tests | `cd backend && npm test` | text cleaning, prompt fencing, schema validation, JSON retry, PDF retry, env validation |
| Backend end-to-end | `cd backend && python3 test/make-fixtures.py /tmp/fixtures && npm run build && npm run test:smoke` | needs Postgres running; boots the API against a **fake Gemini server** (`test/fake-gemini.mjs`) and exercises ~75 checks: auth/refresh rotation, uploads, OCR, every feature, tenant isolation, retries, rate limiting. No API key or cost. |
| Browser end-to-end | `cd frontend && python3 e2e/ui_flow.py` | Playwright + Chromium; drives the real UI against a running API |
| Slow-AI regression | `python3 e2e/slow_analysis.py` | Needs the fake Gemini running; makes it answer in ~4s and checks report pages show a "working" state instead of crashing |
| Type/lint/build | `npm run build`, `npm run lint` in each app | |

## How it works

- **Auth**: short-lived JWT access tokens + rotating refresh tokens (only a SHA-256 is stored). Re-presenting an already-used refresh token revokes all of that user's sessions. Changing the password revokes other sessions. Login/register are rate limited.
- **Background jobs**: analysis, ATS and job-match runs return immediately with `status: "processing"`; the UI polls until `completed`/`failed`. Jobs stuck >5 min (e.g. server restart) are reported as failed.
- **AI layer** (`backend/src/modules/ai`): prompts fence untrusted resume/JD text and tell the model to treat it as data; replies are parsed as JSON, validated with zod (scores clamped to 0–100, missing core scores rejected), and re-asked once if malformed. Provider calls have a timeout and exponential-backoff retries on 429/5xx.
- **PDF handling**: `pdf-parse` → cleaning (bullets, hyphenation, page numbers, repeated headers) → OCR fallback for scans. See "Known issues" for a parser quirk worked around here.
- **Data isolation**: every query is scoped to the authenticated user; other users' IDs return 404.

## Known limitations / decisions to revisit

- **File storage**: only the `local` driver (disk/volume) is implemented. `STORAGE_DRIVER=s3` is not supported yet (clear error).
- **Tokens in the browser** are kept in `localStorage` (simple, but readable by any XSS). Moving the refresh token to an `HttpOnly` cookie is the next hardening step. Two browser tabs refreshing at the exact same moment can trip refresh-reuse detection and sign you out.
- **`pdf-parse` quirk**: its bundled pdf.js throws "bad XRef entry" on the *first* parse after every process start. `PdfParserService` retries (then falls back to `pdftotext`); don't remove that.
- **Docker build is untested here** (no Docker in the authoring sandbox); the backend, frontend, migrations, OCR and nginx-independent flows were all run directly. Run `docker compose up --build` once and check `docker compose logs backend`.
- The AI output quality was verified only against a fake Gemini server (schema/flow level). Run a few real resumes through it and tune the prompts in `prompts/prompt-templates.ts`.
- Dashboard "delta" = newest score minus the first-ever score. History "delta" = change vs the previous run of the same type for the same resume.

## License
MIT.
