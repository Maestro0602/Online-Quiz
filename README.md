# qiuizez

Real-time collaborative team and solo quiz platform built for instructors, hosts, and students with live WebSocket gameplay, instant scoring, and team balancing.

- **Live URL:** https://quizez.onrender.com
- **API Docs (Swagger UI):** https://quizez.onrender.com/api/docs

---

## Screenshots

Wireframes and design-system previews for all 8 screens live in [`docs/wireframes/`](./docs/wireframes/README.md):

- Theme & Design System: [`docs/wireframes/00_theme_and_design_system.svg`](./docs/wireframes/00_theme_and_design_system.svg)
- Host Lobby & Team Picker Wheel: [`docs/wireframes/05_host_lobby.svg`](./docs/wireframes/05_host_lobby.svg)
- Full Flow Overview: [`docs/wireframes/all_screens_wireframe.svg`](./docs/wireframes/all_screens_wireframe.svg)

---

## Architecture

```mermaid
flowchart LR
  Web["web: Vue 3 + Vite + Pinia\n(Nginx in Docker)"] -->|HTTPS / REST + Bearer JWT| API["api: NestJS 10\nREST + Socket.IO Gateway"]
  Web <-->|WebSockets / Socket.IO| API
  API -->|Parameterized SQL / pg| DB[("db: PostgreSQL 16\n(Neon in production)")]
  Shared["shared: TypeScript contracts\n& TEAM_PRESETS"] -.-> Web
  Shared -.-> API
```

- **`shared/`** — Shared TypeScript interfaces, roles (`instructor`, `teacher`, `host`, `student`, `user`), and `TEAM_PRESETS`.
- **`client/`** — Vue 3 SPA (`<script setup lang="ts">`, Vue Router with role guards, Pinia stores, 4-theme engine, reusable `<TeamSpinWheel />`, `<QuestionMedia />`, `<SessionStateCard />`).
- **`server/`** — Modular NestJS 10 API (`AuthModule`, `QuizzesModule`, `SessionsModule`), `GameGateway` (Socket.IO), `helmet()` CSP, `dtoPipe()` strict validation, proxy-aware `@nestjs/throttler`, and Swagger/OpenAPI at `/api/docs`.
- **Architecture Decision Records:** [`docs/adr/001-web-security-hardening.md`](./docs/adr/001-web-security-hardening.md), [`docs/adr/002-m4-architecture-testing-and-openapi.md`](./docs/adr/002-m4-architecture-testing-and-openapi.md), and [`docs/adr/003-m5-docker-ci-and-deployment.md`](./docs/adr/003-m5-docker-ci-and-deployment.md).

---

## Run it locally

### Option A: One-command Docker stack (recommended)

1. Copy the example env file:
   ```bash
   cp .env.example .env
   ```
   *(On Windows PowerShell: `Copy-Item .env.example .env`)*
2. Start PostgreSQL, NestJS API, and Vue/Nginx frontend:
   ```bash
   docker compose up --build
   ```
3. Open [http://localhost:5173](http://localhost:5173) (API + Swagger available at [http://localhost:3001/api/docs](http://localhost:3001/api/docs)).

### Option B: Local Node.js development

1. Install dependencies:
   ```bash
   npm install
   ```
2. Start backend (`:3001`) and frontend (`:5173`):
   ```bash
   npm run dev
   ```
3. Open [http://localhost:5173](http://localhost:5173).

---

## Environment variables

| Name | Purpose | Example |
| :--- | :--- | :--- |
| `PORT` | HTTP port for the NestJS API server | `3001` |
| `NODE_ENV` | Runtime mode (`production` enforces secret checks and disables demo login) | `development` |
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://postgres:postgrespassword@localhost:5432/online_quiz` |
| `JWT_SECRET` | HS256 signing secret (minimum 32 chars required in production) | `replace-with-32-char-random-secret` |
| `ENCRYPTION_KEY` | AES-256-GCM email encryption key (minimum 32 chars required in production) | `replace-with-32-char-random-key` |
| `ALLOWED_ORIGINS` | Comma-separated CORS & Socket.IO origin allowlist | `http://localhost:5173,http://localhost:3001` |
| `HOST_INVITE_CODE` | Optional invite code to unlock the `host` role on registration | `QUIZHOST` |
| `AUTH_RATE_LIMIT` | Max auth (`login`/`register`) requests per 60s per client IP | `10` |

---

## Test accounts

All seeded accounts use the password `password123`:

| Role | Email | Password |
| :--- | :--- | :--- |
| Instructor | `ada@university.edu` | `password123` |
| Instructor | `alan@university.edu` | `password123` |
| Student | `alex@student.edu` | `password123` |
| Student | `bella@student.edu` | `password123` |
| Student | `carlos@student.edu` | `password123` |
| Student | `diana@student.edu` | `password123` |

*(Note: 1-click Demo Login is enabled only in development and disabled when `NODE_ENV=production`; use the normal Sign In form on the live site.)*

---

## API documentation

- **Swagger UI:** `/api/docs` (local: `http://localhost:3001/api/docs`, live: `https://quizez.onrender.com/api/docs`)
- **OpenAPI 3 JSON:** `/api/docs-json`

---

## Tests

Run linting, build, and all automated unit + E2E tests (Node's native test runner over compiled TypeScript):

```bash
npm run lint
npm test
npm run build
```

Test suites in `server/tests/`:
- `crypto.test.ts` — Unit tests for salted `scrypt` password hashing and AES-256-GCM email encryption.
- `services.test.ts` — Unit tests for `AuthService`, `QuizzesService`, and `SessionsService`.
- `api.test.ts` — E2E REST API tests (JWT role guards, IDOR ownership checks, DTO mass-assignment protection, `image_url` validation, `helmet` headers, `429` rate limit, Swagger `/api/docs-json`).
- `gameplay.test.ts` — WebSocket `GameGateway` tests (Solo/team lobby controls, live progress, Team Sync Bonus, host JWT auth, active answer-key redaction).
