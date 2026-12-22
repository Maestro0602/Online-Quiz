# ADR-001: End-to-End Web Security Hardening

- **Status:** Accepted & Implemented
- **Date:** 2026-12-14
- **Scope:** Full-stack (`client/`, `server/`, `shared/`) — Injection/XSS, Access Control, Configuration & Auth Hardening

## Context

`qiuizez` is a real-time multiplayer team quiz application built with Vue 3 + Pinia, NestJS 10 + Socket.IO, and PostgreSQL (`pg` + Prisma schema). Following our security audit and OWASP/web-security review, relying solely on client-side checks, permissive defaults, or unauthenticated WebSocket events left critical and high-risk gaps across authentication, authorization, answer-key secrecy, mass assignment, transport headers, and abuse prevention.

## Decisions

### 1. Injection & Cross-Site Scripting (Part 1)
1. **Parameterized SQL Only (`server/src/db/index.ts`):** All database reads and writes use parameterized PostgreSQL placeholders (`$1, $2, ...`) with bound value arrays; string interpolation in SQL queries is prohibited.
2. **HTML Escaping (`client/src/`):** User-controlled strings (nicknames, quiz titles, prompts, options, `code_snippet`) are rendered strictly through Vue mustache interpolation (`{{ }}`). `v-html` and direct `innerHTML` assignments are prohibited.
3. **Strict Image URL Scheme Validation (`server/src/routes/quizzes.ts`, `client/src/components/QuestionMedia.vue`):** Question `image_url` values are validated via `new URL(...)` on both the API and the Vue renderer to allow only `http:` and `https:` schemes, blocking `javascript:` or SVG `data:` XSS vectors.
4. **Content Security Policy (`server/src/app.setup.ts`):** Registered `helmet` with an explicit CSP restricting scripts to `'self'`, permitting styles from `'self'` / `'unsafe-inline'` / `https://fonts.googleapis.com`, fonts from `https://fonts.gstatic.com`, images from `'self'` / `https:` / `data:`, and WebSocket/HTTP connections to `'self'` and configured `ALLOWED_ORIGINS`.

### 2. Access Control, Ownership & Mass Assignment (Part 2)
1. **Strict Password & Allowlisted Demo Login (`server/src/routes/auth.ts`):** `POST /api/auth/login` rejects missing passwords and verifies hashes with `verifyPassword()`. `GET /api/auth/demo-users` and `POST /api/auth/demo-login` are restricted to `SEEDED_DEMO_USER_IDS`, and `demo-login` is disabled (`403`) when `NODE_ENV === 'production'`.
2. **Role Guards ≠ Resource Ownership (`server/src/routes/quizzes.ts`, `server/src/routes/sessions.ts`, `server/src/socket/handler.ts`):**
   - `CreatorAuthGuard` (`instructor`, `teacher`) and `HostAuthGuard` (`instructor`, `teacher`, `host`) authenticate requests via HS256 JWTs (`Authorization: Bearer <token>`).
   - Server-owned fields (`instructor_id`, `instructor_name`, `host_user_id`, question IDs) are derived server-side and never trusted from request bodies.
   - Quiz `PUT`/`DELETE`/`publish`, quiz draft reads/answer keys, and session `start`/`next`/`end` enforce record ownership (`sub === instructor_id` / `host_user_id`).
   - All 8 host-only Socket.IO events (`session:start`, `session:show_result`, `session:next_question`, `session:end`, `session:randomize_teams`, `session:add_player`, `session:remove_player`, `session:set_team_count`) verify a signed host JWT (`handshake.auth.token`) and session ownership (`payload.sub === session.host_user_id`).
3. **Mass Assignment Defense (`server/src/app.setup.ts`, `server/src/modules/*/*.dto.ts`):** Enabled global `ValidationPipe` and per-route `dtoPipe(DtoClass)` (`whitelist: true`, `forbidNonWhitelisted: true`, `transform: true` — ensuring `class-validator` / `class-transformer` enforcement works identically under both `tsx`/esbuild and `tsc`) across `AuthController`, `QuizzesController`, and `SessionsController`. Unknown or server-owned fields (`instructor_id`, `host_user_id`, `question.id`) are rejected with `400 Bad Request`.
4. **Active-Round Answer Key & Data Exposure Protection (`server/src/routes/sessions.ts`, `server/src/routes/quizzes.ts`, `server/src/socket/handler.ts`):** Password hashes are stripped from all auth responses; `sanitizeSessionForClient()` strips `correct_option_index` during `question_active` across REST and WebSocket payloads; public/non-owner quiz reads hide unpublished drafts and `correct_option_index`.
5. **Frontend Route Guards (`client/src/router/index.ts`):** Added `router.beforeEach` role checks (`requiresInstructor`, `requiresHost`) as UX defense-in-depth alongside backend guards.
6. **CORS Allowlist & Bearer Auth (`server/src/app.setup.ts`, `server/src/socket/handler.ts`):** Replaced wildcard `origin: '*'` with an `ALLOWED_ORIGINS` allowlist. Because authentication uses explicit `Authorization: Bearer` headers rather than cookies, cross-site requests cannot carry credentials automatically (CSRF mitigation).

### 3. Configuration, Headers & Auth Hardening (Part 3)
1. **Fail-Fast Production Secrets (`server/src/utils/jwt.ts`, `server/src/utils/crypto.ts`, `server/src/routes/auth.ts`):** When `NODE_ENV === 'production'`, startup fails immediately if `JWT_SECRET` or `ENCRYPTION_KEY` is missing or shorter than 32 characters, and the default `'QUIZHOST'` invite-code fallback is disabled (`HOST_INVITE_CODE.length > 0` required).
2. **Security Headers & Proxy Support (`server/src/app.setup.ts`):** Enabled `app.set('trust proxy', 1)` and `helmet()` (`nosniff`, `X-Frame-Options`, HSTS, CSP, removing `X-Powered-By`).
3. **Brute-Force Rate Limiting (`server/src/app.module.ts`, `server/src/guards/client-ip-throttler.guard.ts`, `server/src/routes/auth.ts`):** Configured `@nestjs/throttler` (`ttl: 60_000`, `limit: 10` by default via `AUTH_RATE_LIMIT`) on `POST /api/auth/login` and `POST /api/auth/register` using a custom `ClientIpThrottlerGuard` that keys on `cf-connecting-ip` / first `x-forwarded-for` entry so rate limiting holds behind multi-hop Cloudflare/Render proxies.
4. **Uniform Auth Errors & Production Demo Lockdown (`server/src/routes/auth.ts`, `server/src/modules/auth/auth.service.ts`, `client/src/views/LoginView.vue`, `client/src/stores/auth.ts`):** `login` returns a uniform `401 Invalid email or password` (preventing email enumeration), `GET /api/auth/demo-users` returns `{ users: [], demo_enabled: false }` in production, `quickSwitchUser()` aborts without mutating local auth state on non-OK responses, and guest joins use `setGuestUser()` directly.
5. **Swagger-Scoped CSP & Worker Directive (`server/src/app.setup.ts`):** Added `workerSrc: ["'self'", 'blob:']` for `canvas-confetti` web workers and skipped `helmet` CSP strictly on `/api/docs` so Swagger UI renders while keeping strict `script-src 'self'` across every app and API route.
6. **Complete Frontend Route Guarding (`client/src/router/index.ts`, `client/src/views/HomeView.vue`):** Removed the `/instructor/session/preview` guard bypass so all host routes require `isHost`, and hid the `Host` shortcut button from logged-in students.
7. **Generic Unexpected Errors:** Unexpected errors do not return raw stack traces or internal DB details to clients.
8. **Dependency Audit (`npm audit --omit=dev`):** Ran `npm audit fix --omit=dev`, reducing production advisories from 14 (including 1 critical in `cross-spawn`) to 8 remaining transitive advisories in `@nestjs/common` / `@nestjs/core` / `@nestjs/platform-express` (`multer`, `body-parser`, `qs`) whose remediation requires a breaking major upgrade to NestJS 12 (planned for a future framework upgrade milestone).

## Consequences

- **Positive:** Protects quiz integrity, host controls, user credentials, and endpoints against OWASP Top 10 vectors, mass assignment, brute-force logins, and script injection, verified by automated tests (`npm test`).
- **Trade-offs:** Strict `forbidNonWhitelisted: true` validation rejects clients sending unwhitelisted extra JSON properties (`400`), so frontend forms (`QuizEditorView.vue`, `InstructorDashboardView.vue`) must send only explicit DTO fields. Rate limiting behind reverse proxies relies on `trust proxy` being enabled.
