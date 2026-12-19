# Incident & Runbook Tracker

A pure MERN stack monorepo (`server/` + `client/`) for tracking operational incidents, linking remediation runbooks with Markdown previews, and monitoring reliability metrics. No AI integrations.

## Tech Stack

- **Backend (`server/`):** Node.js (ESM), Express.js, Mongoose, Zod (`^4.6.7`), dotenv, cors, bcryptjs, jsonwebtoken
- **Testing (`server/`):** Jest (`^29.7.0` with `--experimental-vm-modules`), Supertest (`^7.0.0`)
- **Frontend (`client/`):** React 18 (Vite), Tailwind CSS, React Router, lucide-react, react-markdown

## Project Structure

```text
incident-tracker/
├── server/
│   ├── .env.example
│   ├── package.json
│   ├── src/
│   │   ├── config/db.js
│   │   ├── controllers/
│   │   │   ├── authController.js
│   │   │   ├── incidentController.js
│   │   │   └── runbookController.js
│   │   ├── middleware/
│   │   │   ├── authMiddleware.js
│   │   │   ├── errorMiddleware.js
│   │   │   └── validate.js
│   │   ├── models/
│   │   │   ├── Incident.js
│   │   │   ├── Runbook.js
│   │   │   └── User.js
│   │   ├── routes/
│   │   │   ├── authRoutes.js
│   │   │   ├── incidentRoutes.js
│   │   │   └── runbookRoutes.js
│   │   ├── seed.js
│   │   └── server.js
│   └── tests/
│       └── incidents.test.js
└── client/
    ├── index.html
    ├── package.json
    ├── postcss.config.js
    ├── tailwind.config.js
    ├── vite.config.js
    └── src/
        ├── api/client.js
        ├── components/
        │   ├── Layout.jsx
        │   ├── ProtectedRoute.jsx
        │   ├── RunbookModal.jsx
        │   └── StatusBadge.jsx
        ├── context/AuthContext.jsx
        ├── pages/
        │   ├── AuthPage.jsx
        │   ├── DashboardPage.jsx
        │   ├── IncidentDetailPage.jsx
        │   ├── IncidentFormPage.jsx
        │   └── RunbooksPage.jsx
        ├── App.jsx
        ├── index.css
        └── main.jsx
```

## API Contract

All `/api/incidents*` and `/api/runbooks*` endpoints require `Authorization: Bearer <token>`.

| Method | Endpoint | Auth | Notes |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Returns `200 { status: "ok", timestamp }` |
| `POST` | `/api/auth/register` | Public | Creates user, returns `{ token, user }` (`201`) |
| `POST` | `/api/auth/login` | Public | Verifies credentials, returns `{ token, user }` (`200`) |
| `GET` | `/api/auth/me` | Bearer | Returns current user (excludes `password`) |
| `GET` | `/api/incidents` | Bearer | Filters: `?status=`, `?severity=`, `?search=` (regex-escaped) |
| `GET` | `/api/incidents/stats` | Bearer | Single `$facet` aggregation returning `{ total, openCritical, byStatus, bySeverity, avgMttrMinutes }` |
| `GET` | `/api/incidents/:id` | Bearer | `validateObjectId('id')`; populates linked `runbook` and `createdBy` |
| `POST` | `/api/incidents` | Bearer | `validate(incidentCreateSchema)`; trims `title`, normalizes `runbook: ""` to `null`, sets `resolvedAt` if created with `status: "resolved"` |
| `PUT` | `/api/incidents/:id` | Bearer | `validateObjectId('id')` then `validate(incidentUpdateSchema)`; partial updates supported; manages `resolvedAt` transitions |
| `DELETE` | `/api/incidents/:id` | Bearer | `validateObjectId('id')`; returns `404` if missing |
| `GET` | `/api/runbooks` | Bearer | Filters: `?service=`, `?search=` (regex-escaped) |
| `GET` | `/api/runbooks/:id` | Bearer | `validateObjectId('id')` |
| `POST` | `/api/runbooks` | Bearer | `validate(runbookCreateSchema)`; trims & case-insensitively deduplicates `tags` (max 20) |
| `PUT` | `/api/runbooks/:id` | Bearer | `validateObjectId('id')` then `validate(runbookUpdateSchema)`; partial updates supported |
| `DELETE` | `/api/runbooks/:id` | Bearer | `validateObjectId('id')`; returns `404` if missing; clears `Incident.runbook` refs to `null` |

### Enums (lowercase)

- **Severity:** `low` | `medium` | `high` | `critical`
- **Status:** `open` | `investigating` | `mitigated` | `resolved`

### Error Formats

- **Zod validation (`400`):** `{ "message": "Validation failed", "errors": [{ "path": "title", "message": "..." }] }`
- **Invalid ObjectId (`400`):** `{ "message": "Invalid ObjectId format", "errors": [{ "path": "id", "message": "Must be a 24-character hexadecimal ObjectId" }] }`
- **CORS allowlist rejection (`403`):** Returned when an unlisted browser `Origin` calls the API. If Vite falls back from `5173` to another port (e.g., `5176`), add that origin to `CLIENT_URL` in `server/.env` and restart `npm run dev`.
- **Centralized errors (`404` / `409` / `500`):** `{ "message": "..." }` (`stack` included only when `NODE_ENV !== "production"`)

## Local Setup & Verification (PowerShell)

### 1. Environment Variables (`server/.env`)

```powershell
cd server
Copy-Item .env.example .env
```

Keys in `server/.env.example`:

- `PORT=5000`
- `MONGO_URI=mongodb://127.0.0.1:27017/incident-runbook-tracker`
- `JWT_SECRET=replace-with-a-strong-random-secret`
- `CLIENT_URL=http://localhost:5173` (supports comma-separated origins; defaults to `http://localhost:5173,http://127.0.0.1:5173` when unset; requests without an `Origin` header are allowed)

> **Tip:** Generate a strong secret locally with:
> `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
> If Vite starts on a fallback port (such as `http://localhost:5176`), append it to `CLIENT_URL` (e.g., `CLIENT_URL=http://localhost:5173,http://localhost:5176`) and stop/restart `npm run dev` in `server/` (`node --watch` typically does not reload `.env` edits on its own).

### 2. Backend

```powershell
cd server
npm install
npm test        # runs Jest + Supertest integration suite (mocked Mongoose layer)
npm run seed    # requires a reachable MongoDB instance in server/.env
npm run dev     # starts Express API on http://localhost:5000
```

### 3. Frontend

```powershell
cd client
npm install
npm run build   # production Vite bundle
npm run dev     # starts React app on http://localhost:5173 (proxies /api -> :5000)
```

### Demo Credentials (after running `npm run seed`)

- **Email:** `admin@incidenttracker.dev`
- **Password:** `password123`

Seeded dataset: **3 runbooks** and **4 incidents** (all lowercase enums, valid linked runbook IDs, and 1 resolved incident with `resolvedAt` 2 hours after `createdAt` so MTTR displays real values).

## Verification Snapshot

- **Automated suite (`server/`):** `npm test` — `15/15` Jest + Supertest integration tests passing (`1` suite, `8.703 s`, `0` hanging handles; mocked Mongoose layer).
- **Frontend build (`client/`):** `npm run build` — clean Vite production bundle (`0` errors, `14.52s`).
- **Live MongoDB Atlas smoke check:** Seeded `3` runbooks and `4` incidents (`admin@incidenttracker.dev`); dashboard KPIs loaded from `GET /api/incidents/stats` (`OPEN: 1`, `CRITICAL: 1`, `RESOLVED: 1`, `AVG MTTR: 2h`).

## Design Decisions & Known Limitations

- **Team-wide incident editing:** Authenticated engineers can edit any incident or runbook instead of enforcing strict per-user edit ownership, matching typical on-call handoff workflows.
- **No refresh tokens:** JWT access tokens are signed with a `7d` expiration and stored in `localStorage`.
- **No optimistic locking:** Documents do not enforce a custom version/ETag check on concurrent `PUT` updates.
- **Mocked Mongoose in automated tests:** `server/tests/incidents.test.js` runs deterministically without an external MongoDB or ephemeral replica set by mocking Mongoose model methods and restoring them in `afterEach`. Database seeding and live API smoke testing use the MongoDB instance configured in `server/.env`.

## AI Tool Usage & Code0 Engineering Log

- **Task 1 — Code0 Graph & Data-Flow Audit:** Mapped the monorepo (`11` nodes / `15` edges) and identified real gaps. Independent verification caught that `validate.js` and `errorMiddleware.js` were stubs rather than working handlers, confirmed the API uses `PUT`, lowercase enums, and `client/src/api/client.js`, and pushed back on adding strict per-user edit ownership in favor of team-wide on-call collaboration.
- **Task 2 — Zod Validation & Central Error Handling (Code0 → Recovery):** A read-only audit of the Code0 plan caught the missing `req.body = result.data;` assignment and minor wording slips. Code0 worked on isolated branch `code0/zod-validation-central-errors` and hit OpenRouter's free daily cap (`55 of 50`) after partial commit `63e641a5` (where `manual:` verification prose had also been executed as a shell command). The partial `validate.js` bugs (`_schema`/`_req` mismatches, `issue.issue.message`, missing named exports) and duplicate import in `incidentRoutes.js` were fixed, the remaining Task 2 files (`errorMiddleware.js`, `runbookRoutes.js`, controllers, `server.js`) were completed, and the recovery was merged to `main` at `19bc291`.
- **Tasks 3–5 — Antigravity on Isolated Feature Branches:**
  - **Task 3 (`feat/incident-stats-resolved-at`, merged at `f454eef`):** Added automatic `resolvedAt` lifecycle transitions, replaced the `501` stub with a single `$facet` aggregation pipeline for `GET /api/incidents/stats`, verified `User.js` uses `password` and `GET /api/health` is mounted before `notFound`, and documented `DashboardPage.jsx` mismatches.
  - **Task 4 (`feat/frontend-wiring-polish`, merged at `2c215c0`):** Added `openCritical` to `GET /api/incidents/stats`, wired `DashboardPage.jsx` KPI cards directly to the server stats endpoint, preserved `error.errors` in `client/src/api/client.js`, rendered field-level Zod errors with matching `maxLength` attributes in `IncidentFormPage.jsx` and `RunbookModal.jsx`, and added resolution `Duration` display in `IncidentDetailPage.jsx`. Verified via `node --check`, `openCritical` checks, and `vite build`.
  - **Task 5 (`feat/tests-cors-docs`, merged at `721ceaf`):** Replaced `test.todo` stubs with `15/15` passing Jest + Supertest integration tests in `server/tests/incidents.test.js`, hardened CORS in `server/src/server.js` using `CLIENT_URL`, sanity-checked `seed.js` and `IncidentDetailPage.jsx`, and finalized this `README.md`.