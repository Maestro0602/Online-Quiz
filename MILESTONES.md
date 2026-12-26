# Project Milestones & Design Explanations — `qiuizez`

## M0 Proposal (Week 3)
* [x] `PROPOSAL.md` follows Appendix A template.
* [x] Problem stated in two sentences; target users and roles named (`instructor`, `teacher`, `host`, `student`, `user`).
* [x] User stories with acceptance criteria defined.
* [x] MVP scope split into must-have and nice-to-have.
* [x] 6 core entities (`User`, `Quiz`, `Question`, `GameSession`, `Team`, `TeamMember`) with attributes and relations.
* [x] Stretch feature chosen: **Real-Time Live Updates via WebSockets (Socket.IO)** with an interactive SVG Team Picker Spin Wheel and live teammate pick sync.

### M0 Explain: Which story did you cut from the MVP, and why?
We cut **Live Per-Question Team Text Chat and Sabotage Power-Up Cards** ("Freeze Opponent Screen" / "Double Streak Shield") from the MVP. Each round runs on a fast 15–20 second timer, and forcing students on mobile screens to type chat messages or target sabotage cards while reading the host screen and selecting one of 4 geometric options caused severe UI clutter and missed answers. Cutting chat and power-ups let us focus on high-impact collaborative features—specifically the Team Picker Spin Wheel, live teammate pick chips, and the unanimous `+100 pts` Team Sync Bonus.

---

## M1 Frontend Prototype (Week 5)
* [x] Wireframes of all 8 main screens and 4-theme design system in [`docs/wireframes/`](./docs/wireframes/README.md).
* [x] Vue 3 + TypeScript app created with Vite; strict mode enabled (`client/tsconfig.json`); ESLint passes.
* [x] 7 routes including 4 parameterized detail routes (`/instructor/quiz/:id/edit`, `/instructor/session/:roomCode`, `/play/:roomCode`, `/summary/:roomCode`).
* [x] Client-side form validation in `QuizEditorView.vue`, `LoginView.vue`, and `HomeView.vue`.
* [x] Pinia stores (`auth.ts`, `quiz.ts`, `game.ts`) and service layer (`m1` branch local JSON mock API).
* [x] Loading, empty, and error states visible across dashboard and session recovery views.

### M1 Explain: What state lives in the store and what stays inside a component? Why?
* **Pinia Stores (`client/src/stores/`):** Global cross-route state—authenticated `user` & JWT `token` (`useAuthStore`), the instructor's `quizzes` catalog & CRUD loading/error flags (`useQuizStore`), and live multiplayer `session`, `myTeam`, `teammatePicks`, `answersReceived`, and `timeRemaining` (`useGameStore`). Multiple views (navbar, dashboard, editor, host lobby, student gamepad) must read and react to these values simultaneously.
* **Local Component State (`ref()` in `<script setup>`):** Transient UI and unsaved draft state—modal visibility (`showLaunchModal`), spin wheel rotation angle (`wheelRotation`), inline add-player input (`newPlayerName`), and the draft `quizForm` in `QuizEditorView.vue`. Keeping unsaved form drafts local prevents half-edited changes from mutating the global Pinia catalog if the instructor navigates away without clicking Save.

---

## M2 Backend API (Week 7)
* [x] API contract (Appendix B format) and ERD documented (archived at tag `m2`; kept private in local docs).
* [x] NestJS API organized with one module per resource (`AuthModule`, `QuizzesModule`, `SessionsModule`), each with its own controller, injectable service, and DTOs under `server/src/modules/`.
* [x] Prisma schema ([`server/prisma/schema.prisma`](./server/prisma/schema.prisma)), SQL migration ([`server/prisma/migrations/20261202000000_init/migration.sql`](./server/prisma/migrations/20261202000000_init/migration.sql)), and seed script ([`server/prisma/seed.ts`](./server/prisma/seed.ts)); PostgreSQL runs in Docker via [`docker-compose.yml`](./docker-compose.yml).
* [x] Full CRUD endpoints for Users/Auth, Quizzes/Questions, and Game Sessions with server-side validation.
* [x] Correct HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`) and consistent NestJS error JSON.

### M2 Explain: Why did you choose this relation (1-N or N-N) between two of your entities?
1. **One-to-Many (`Quiz` 1 → N `Question`):** Every `Question` belongs exclusively to a single `Quiz` via `quizId` with `ON DELETE CASCADE`. Because quiz questions are tightly authored for a specific quiz's topic, timing, and ordering (`orderIndex`), a 1-N relation keeps queries simple, prevents orphaned questions when a quiz is deleted, and avoids unnecessary join-table complexity.
2. **Many-to-Many via Join Entity (`User` N ↔ N `Team` through `TeamMember`):** A single student (`User`) participates in many teams across different game sessions over a semester, and each `Team` holds multiple students. Using an explicit `TeamMember` join entity (rather than a bare array of user IDs) allows us to store match-specific attributes directly on the relationship—specifically `individualScore` (used to calculate the Top Individual MVPs on the post-game podium) and `isOnline` connection status.

---

## M3 Integrated App (Week 9)
* [x] **Frontend–Backend Integration:** All Vue views (`HomeView.vue`, `LoginView.vue`, `InstructorDashboardView.vue`, `QuizEditorView.vue`, `HostGameView.vue`, `StudentGameView.vue`, `SummaryView.vue`) connect directly to the live NestJS REST + Socket.IO API backed by PostgreSQL (mock API removed from main branch).
* [x] **Authentication & Password Hashing:** Registration, login, and logout implemented in `server/src/routes/auth.ts` and `client/src/stores/auth.ts`; passwords are salted and hashed with `scrypt` (`server/src/utils/crypto.ts`) and never returned in API responses.
* [x] **Backend Authorization & Ownership:** `CreatorAuthGuard` and `HostAuthGuard` verify signed HS256 JWTs and multi-tier roles (`instructor`, `teacher`, `host`, `student`, `user`); quiz writes/drafts, session controls, and all 8 host-only WebSocket events enforce resource ownership (`sub === instructor_id` / `host_user_id`).
* [x] **Frontend Authorization:** `router.beforeEach` role guards protect `/instructor`, quiz editor, and host session routes (`client/src/router/index.ts`), and the UI hides host-only controls from students and hides Demo Login in production.
* [x] **Security Hardening & Checklist Verified:** Strict DTO mass-assignment protection (`ValidationPipe` + `dtoPipe` with `forbidNonWhitelisted`), `http:`/`https:` `image_url` XSS scheme checks, `helmet()` CSP & security headers, proxy-aware `@nestjs/throttler` login/register rate limiting, active-round `correct_option_index` redaction, restricted `ALLOWED_ORIGINS` CORS, production secret fail-fast (`>= 32` chars), and automated security regression tests (`npm test`). Architectural decisions recorded in [`docs/adr/001-web-security-hardening.md`](./docs/adr/001-web-security-hardening.md).

### M3 Explain: Where is the token stored in the browser, and what attack does that choice protect against or expose?
The signed HS256 JWT is stored in **`localStorage`** under the `quizchaos_user` key (`client/src/stores/auth.ts`) and sent explicitly in the `Authorization: Bearer <token>` HTTP header (REST) and the Socket.IO `auth.token` handshake (`client/src/stores/game.ts`).

* **Attack it protects against — CSRF (Cross-Site Request Forgery):** Because authentication does not use automatic browser session cookies, an external malicious website cannot force the victim's browser to auto-attach credentials or read `localStorage` across origins to populate the `Authorization` header.
* **Attack it exposes — XSS (Cross-Site Scripting):** Any JavaScript executing within our own origin can read `localStorage.getItem('quizchaos_user')` and exfiltrate the JWT. To mitigate this risk, all user-supplied text renders strictly through Vue `{{ }}` escaping (zero `v-html` or `innerHTML`), question image URLs validate `http:`/`https:` protocols on both client and server, and `helmet` enforces a Content Security Policy (`script-src 'self'`).

---

## M4 Feature Complete (Week 12)
* [x] **Every MVP user story works end to end:** Registration/login/logout, instructor dashboard & quiz CRUD (True/False, ordering, duplicate, `code_snippet`, `image_url`), live session launch, guest/student PIN join, team auto-balancing, live answers, reveal charts, and post-game MVP podium summary all work end to end on `https://quizez.onrender.com`.
* [x] **Stretch feature implemented:** Real-time multiplayer via **Socket.IO** (`GameGateway` + `useGameStore`) featuring live `Answers Locked In: X / Y` tracking, interactive lobby `INPUTS` controls (`+ Add`, `+ Bots`, remove, `2/3/4` groups), native SVG **Team Picker Spin Wheel** (`<TeamSpinWheel />`), live teammate pick chips (`team:member_picked`), and the unanimous `+100 pts` **Team Sync Bonus** (`team:sync_bonus`).
* [x] **Unit tests for core services & E2E tests for main endpoints (all green):**
  * Unit tests: [`server/tests/crypto.test.ts`](./server/tests/crypto.test.ts) (scrypt hashing, AES-256-GCM email encryption) and [`server/tests/services.test.ts`](./server/tests/services.test.ts) (`AuthService`, `QuizzesService`, `SessionsService`).
  * E2E / Integration tests: [`server/tests/api.test.ts`](./server/tests/api.test.ts) (REST API, JWT role guards, ownership IDOR, DTO mass-assignment, `image_url` XSS check, `helmet` headers, `429` rate limit, Swagger `/api/docs-json`) and [`server/tests/gameplay.test.ts`](./server/tests/gameplay.test.ts) (WebSocket host auth, active answer-key redaction, lobby balancing, Team Sync Bonus).
* [x] **Swagger documentation available:** OpenAPI 3 specification and interactive Swagger UI mounted at `/api/docs` (JSON at `/api/docs-json`) via `@nestjs/swagger` and `swagger-ui-express` in [`server/src/app.setup.ts`](./server/src/app.setup.ts), with `@ApiTags`, `@ApiBearerAuth`, `@ApiOperation`, and `@ApiProperty` decorators across controllers and DTOs.
* [x] **Final architecture ADRs documented:** [`docs/adr/001-web-security-hardening.md`](./docs/adr/001-web-security-hardening.md) and [`docs/adr/002-m4-architecture-testing-and-openapi.md`](./docs/adr/002-m4-architecture-testing-and-openapi.md).

### M4 Explain: Pick one test. What bug would it catch?
The **`Ownership checks prevent cross-teacher quiz IDOR and cross-host session control` and `Enforces DTO mass-assignment protection` tests** in [`server/tests/api.test.ts`](./server/tests/api.test.ts) catch two real high-severity bugs that silently break security if left untested:
1. **Missing Ownership Enforcement (IDOR):** If someone checks only `CreatorAuthGuard` (role = `teacher`) and forgets `existing.instructor_id !== req.user.sub`, any authenticated teacher can edit, publish, or delete another teacher's quiz or end another host's live session. This test registers a second teacher and another host and asserts `403 Forbidden` on every cross-account mutation.
2. **Silent `ValidationPipe` Bypass Under `tsx`/esbuild:** When we first added global `ValidationPipe({ whitelist: true, forbidNonWhitelisted: true })`, `POST /api/quizzes` with a forged `instructor_id` returned `201` instead of `400` because `tsx`/esbuild omits `design:paramtypes` metadata at runtime. This test caught the regression immediately and verified our explicit `dtoPipe(DtoClass)` wrapper enforces strict DTO whitelisting identically in dev, test, and production.

---

## M5 Deployed (Week 14)
* [x] **Dockerfiles for frontend & backend + full-stack `docker-compose.yml`:** Dedicated multi-stage [`client/Dockerfile`](./client/Dockerfile) (Vue 3 + Vite -> Nginx with API/Socket.IO proxy in [`client/nginx.conf`](./client/nginx.conf)) and [`server/Dockerfile`](./server/Dockerfile) (NestJS 10 API), orchestrated with `postgres:16-alpine` in [`docker-compose.yml`](./docker-compose.yml).
* [x] **Deployed with HTTPS & one-command local startup:** Live production app running over HTTPS on Render at `https://quizez.onrender.com` (backed by Neon PostgreSQL), and runs locally with a single `docker compose up` (`http://localhost:5173`).
* [x] **GitHub Actions CI workflow:** [`.github/workflows/ci.yml`](./.github/workflows/ci.yml) runs `npm ci`, `npm run lint`, `npm test`, and `npm run build` on every push and pull request.
* [x] **Complete Appendix B `README.md` & clean repo secrets:** [`README.md`](./README.md) documents live URL, screenshots/wireframes, architecture diagram, Docker/local setup, environment variables, test accounts, Swagger `/api/docs`, and tests. Real `.env` files are gitignored; placeholder values are provided in `.env.example` and `server/.env.example`.

### M5 Explain: What happens, step by step, between `git push` and your change being live?
1. **`git push origin master`:** Local commits are uploaded to the `master` branch on GitHub (`Maestro0602/Online-Quiz`).
2. **GitHub Actions CI (`.github/workflows/ci.yml`):** GitHub automatically spawns an `ubuntu-latest` runner with Node 20, installs exact lockfile dependencies (`npm ci`), lints the Vue frontend (`npm run lint`), compiles and executes all unit and E2E tests (`npm test`), and verifies the production build across `shared`, `client`, and `server` (`npm run build`).
3. **Render Webhook Trigger:** On push to `master`, GitHub notifies Render, which queues an automatic production deploy for the `Quizez` Web Service.
4. **Render Build Phase:** Render checks out the new commit and runs `npm install --include=dev && npm run build`, compiling `@quizchaos/shared` (`tsc`), bundling `@quizchaos/client` (`vue-tsc` + `vite build` into `client/dist`), and compiling `@quizchaos/server` (`tsc` into `server/dist`).
5. **Startup & Secret Validation:** Render launches `npm --workspace=server run start` (`node dist/index.js`) with production environment variables (`NODE_ENV=production`, `DATABASE_URL`, `JWT_SECRET`, `ENCRYPTION_KEY`, `ALLOWED_ORIGINS`). On boot, the server verifies production secrets are at least 32 characters, attaches `helmet()` CSP, CORS allowlist, `ValidationPipe`, and Swagger (`/api/docs`), connects to Neon PostgreSQL, ensures tables exist, and hydrates initial state.
6. **Health Check & Traffic Switch:** Once the HTTP and Socket.IO server binds the port and passes Render's health check, Render swaps live HTTPS traffic at `https://quizez.onrender.com` to the new instance with zero manual intervention.
