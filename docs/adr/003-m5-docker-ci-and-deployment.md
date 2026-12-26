# ADR-003: M5 Containerization, CI Pipeline & Deployment Architecture

- **Status:** Accepted & Implemented (Tag `m5`)
- **Date:** 2026-12-26
- **Scope:** Dockerfiles, `docker-compose.yml`, Nginx reverse proxy, GitHub Actions CI, Render deployment, environment templates

## Context

For Milestone 5 (Deployed — Week 14), `qiuizez` needed separate Dockerfiles for frontend and backend, one-command local orchestration via `docker compose up`, automated CI on every push, complete Appendix B README documentation, and strict secret hygiene (`.env` ignored, placeholder `.env.example` files committed). Previously the repository only had a single combined root `Dockerfile`, no CI workflow, and an older `README.md`.

## Decisions

### 1. Split Multi-Stage Dockerfiles & Nginx Reverse Proxy
- **Frontend (`client/Dockerfile` + `client/nginx.conf`):** Multi-stage build compiling `@quizchaos/shared` and `@quizchaos/client` (`vue-tsc` + `vite build`) on `node:20-alpine`, then serving static assets from `nginx:alpine`. Nginx handles Vue Router history-mode fallback (`try_files $uri $uri/ /index.html;`) and reverse-proxies `/api` and `/socket.io/` (with HTTP/1.1 WebSocket `Upgrade` headers) to `http://api:3001`.
- **Backend (`server/Dockerfile`):** Multi-stage build compiling `@quizchaos/shared` and `@quizchaos/server` (`tsc`) on `node:20-alpine`, then installing production-only dependencies (`npm install --omit=dev`) in the runner image and launching `npm --workspace=server run start` on port `3001`.

### 2. Full-Stack Local Orchestration (`docker-compose.yml`)
- Orchestrates 3 services: `db` (`postgres:16-alpine` with `pg_isready` healthcheck and `postgres_data` volume), `api` (built from `server/Dockerfile`, waits for healthy `db`), and `web` (built from `client/Dockerfile`, exposes `5173:80`).
- Provides safe local fallback defaults for `JWT_SECRET`, `ENCRYPTION_KEY`, and `ALLOWED_ORIGINS` (overridable via `.env`) so `docker compose up` starts cleanly in a fresh checkout while keeping real production secrets outside Git.

### 3. GitHub Actions CI Workflow (`.github/workflows/ci.yml`)
- Runs automatically on every `push` and `pull_request` using `ubuntu-latest` and Node 20 with npm cache.
- Executes `npm ci`, `npm run lint` (ESLint on Vue/TS frontend), `npm test` (compiled `tsc -p tsconfig.test.json` + Node test runner covering all 21 unit, service, REST E2E, and WebSocket tests), and `npm run build` across all 3 workspaces.

### 4. Production Deployment & Secret Hygiene
- **Production:** Hosted over HTTPS on Render (`https://quizez.onrender.com`, auto-deploying from `master` with `npm install --include=dev && npm run build`) backed by Neon PostgreSQL and production env vars (`NODE_ENV=production`, `DATABASE_URL`, `JWT_SECRET`, `ENCRYPTION_KEY`, `ALLOWED_ORIGINS`).
- **Environment Templates:** Added placeholder-only `.env.example` and `server/.env.example` and unignored them explicitly in `.gitignore` (`!.env.example`, `!server/.env.example`) while keeping all real `.env*` files gitignored.
- **Appendix B `README.md`:** Documents live URL, screenshots/wireframes, Mermaid architecture diagram, Docker and native local run instructions, environment variable table, seeded test accounts, Swagger `/api/docs`, and test commands.

## Consequences

- **Positive:** Matches M5 deployment, CI, and documentation requirements; keeps frontend and backend independently containerizable; catches lint, build, and test regressions on every Git push.
- **Trade-offs:** Default local secrets in `docker-compose.yml` are strictly for local development and must always be overridden via environment variables in any shared or production deployment.
