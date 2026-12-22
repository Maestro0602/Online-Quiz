# ADR-002: Final M4 System Architecture, Testing Strategy & OpenAPI Documentation

- **Status:** Accepted & Implemented (Tag `m4`)
- **Date:** 2026-12-22
- **Scope:** Full-stack (`shared/`, `client/`, `server/`, deployment, testing, documentation)

## Context

By Milestone 4 (Feature Complete — Week 12), `qiuizez` evolved from an M1 frontend prototype into a deployed, real-time multiplayer team quiz platform running on Render + Neon PostgreSQL. This ADR consolidates the final architectural decisions across the entire post-M4 codebase, complementing [ADR-001](./001-web-security-hardening.md).

## Architectural Decisions

### 1. Monorepo & Shared Contracts (`shared/`, `client/`, `server/`)
- **Workspace Layout:** npm workspaces uniting `@quizchaos/shared` (TypeScript models, `UserRole`, `TEAM_PRESETS`, Socket.IO payload contracts), `@quizchaos/client` (Vue 3 SPA), and `@quizchaos/server` (NestJS 10 REST + Socket.IO server).
- **Single Source of Truth:** Core domain interfaces (`User`, `Quiz`, `Question`, `GameSession`, `Team`, `TeamMember`, `TopContributor`) and `TEAM_PRESETS` live in `shared/src/index.ts` to keep frontend and backend in lockstep without duplication.

### 2. Frontend Architecture (`client/`)
- **Framework & State:** Vue 3 (`<script setup lang="ts">`, strict `vue-tsc`), Vite, Vue Router with `router.beforeEach` role guards, and Pinia stores (`useAuthStore`, `useQuizStore`, `useGameStore`).
- **Theme Template Engine:** Typed `THEME_TEMPLATES` (`client/src/config/themes.ts`), `useTheme()` composable (`client/src/composables/useTheme.ts`), and `<ThemeSwitcher />` supporting 4 cohesive palettes (`ocean`, `sage`, `monochrome`, `classic`) backed by CSS custom properties (`client/src/assets/main.css`), including semantic `--kahoot-*` shape/action tokens.
- **Reusable UI Components:** Extracted `<TeamSpinWheel />` (native SVG participant arc wheel), `<QuestionMedia />` (safe `http:`/`https:` image & code snippet rendering), and `<SessionStateCard />` (loading/error/recovery states) shared across `HostGameView.vue` and `StudentGameView.vue`.
- **Guest vs. Authenticated Flow:** `useAuthStore.setGuestUser()` handles guest player sessions cleanly client-side without invoking production-disabled `/api/auth/demo-login`, while `quickSwitchUser()` strictly requires an HTTP `200` response from `/api/auth/demo-login`.
- **Client Validation & Resilience:** `QuizEditorView.vue` validates `http:`/`https:` image URLs inline and verifies save results before navigating away, preventing silent data loss on `400`/`401`/`403` errors.

### 3. Backend Architecture (`server/`)
- **Modular NestJS 10 API:** Organized into `AuthModule`, `QuizzesModule`, and `SessionsModule` under `server/src/modules/` (with services and validated DTOs), controllers under `server/src/routes/`, and centralized bootstrap middleware in `server/src/app.setup.ts` (shared between production `server/src/index.ts` and integration tests `server/tests/api.test.ts`).
- **Strict Validation Under ESM + `tsx`:** Because `tsx`/esbuild omits `design:paramtypes` metadata at runtime, `dtoPipe(DtoClass)` pairs explicit `expectedType` with global `ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true })` so DTO validation and mass-assignment rejection execute identically in dev, test, and compiled production builds.
- **Real-Time Multiplayer Engine (`server/src/socket/handler.ts`):** NestJS `@WebSocketGateway` on Socket.IO managing live rooms, team auto-balancing, interactive lobby controls (`session:add_player`, `session:remove_player`, `session:set_team_count`, `session:randomize_teams`), `question:progress` (`X / Y`), live teammate pick chips (`team:member_picked`), unanimous `+100 pts` Team Sync Bonus (`team:sync_bonus`, requires `>= 2` members), and active-round `correct_option_index` redaction. All 8 host-only socket events verify a signed HS256 JWT (`handshake.auth.token`) and `session.host_user_id` ownership.
- **Persistence Layer (`server/src/db/index.ts` + `server/prisma/`):** PostgreSQL connected via `pg` with startup schema setup, idempotent seeding, boot hydration, and queued atomic write-through helpers (`dbSaveUser`, `dbSaveQuiz`, `dbDeleteQuiz`, `dbSaveSession`) plus graceful in-memory fallback when offline. Prisma schema, SQL migration (`server/prisma/migrations/20261202000000_init/migration.sql`), and seed script (`server/prisma/seed.ts`) document and manage relational structure.
- **3-Tier Role Model:** `instructor`/`teacher` (manage own quizzes + host own sessions), `host` (secret role via `HOST_INVITE_CODE`, launch/control own sessions only), and `student`/`user` (join and play).

### 4. OpenAPI / Swagger Documentation (`/api/docs`)
- Integrated `@nestjs/swagger` (`^7.4.2`, compatible with NestJS 10) and `swagger-ui-express` in `server/src/app.setup.ts`.
- Annotated `HealthController`, `AuthController`, `QuizzesController`, `SessionsController`, and all DTOs (`@ApiTags`, `@ApiBearerAuth`, `@ApiOperation`, `@ApiProperty` / `@ApiPropertyOptional`).
- Interactive Swagger UI is served at `/api/docs` and raw OpenAPI 3 JSON at `/api/docs-json`. `helmet` CSP is skipped strictly on `/api/docs` so Swagger UI scripts/styles render without weakening the strict `script-src 'self'` policy on the app and API.

### 5. Automated Testing Strategy (`npm test`)
Using Node's built-in `node:test` runner via `tsx --test tests/*.test.ts`:
1. **Crypto Unit Tests (`server/tests/crypto.test.ts`):** Salted `scrypt` password hashing, legacy verification fallback, and AES-256-GCM email encryption/decryption.
2. **Core Service Unit Tests (`server/tests/services.test.ts`):** Direct tests for `AuthService` (registration, duplicate `409`, secret `host_code`, uniform `401` errors, demo allowlist), `QuizzesService` (CRUD & instructor filtering), and `SessionsService` (save/lookup by room code).
3. **REST E2E & Security Tests (`server/tests/api.test.ts`):** Full NestJS HTTP app (`configureApp(app)`) verifying `/api/health`, Swagger `/api/docs-json`, JWT auth & role guards (`401`/`403`/`201`), quiz/session CRUD, cross-teacher/cross-host IDOR protection, owner-only draft & answer-key redaction, `dtoPipe` mass-assignment rejection (`400`), `image_url` protocol validation (`400`), `helmet` headers, and `429` login rate limiting.
4. **WebSocket Gameplay & Security Tests (`server/tests/gameplay.test.ts`):** `GameGateway` live lobby mutations, team resizing, `question:progress`, `team:member_picked`, unanimous `+100 pts` Team Sync Bonus (2+ players only), unauthorized host socket rejection, and active-round answer-key redaction.

### 6. Deployment & Documentation Privacy
- **Hosting:** Deployed on Render (`https://quizez.onrender.com`, Free tier, Singapore) auto-deploying from `master` with `npm install --include=dev && npm run build` and `NODE_ENV=production`, `ALLOWED_ORIGINS`, `JWT_SECRET`, `ENCRYPTION_KEY`, and Neon PostgreSQL `DATABASE_URL`.
- **Internal vs. Public Docs:** Public repository tracks `README.md`, `PROPOSAL.md`, `MILESTONES.md`, `docs/wireframes/`, and `docs/adr/`. Internal/operational docs (`api.md`, `erd.md`, `LIVE_QA_REPORT.md`, `M3_DEMO_GUIDE.md`, `FEATURE.md`) remain gitignored under `Hidden_Docs/`.

## Consequences

- **Positive:** Complete end-to-end feature delivery with real-time team gameplay, defense-in-depth security, interactive OpenAPI docs (`/api/docs`), fast zero-external-runner automated tests (unit + E2E), and a clean production build on Render.
- **Trade-offs & Future Work:**
  - In-memory state synced via write-through helpers runs best as a single Node instance (horizontal scaling would require a Redis Socket.IO adapter and shared throttler store).
  - Remaining transitive advisories in NestJS 10 (`multer`, `body-parser`, `qs`) require a future major upgrade to NestJS 12.
  - Seeded demo accounts remain password-hashed on signup and retain legacy fallback only for pre-seeded fixtures.
