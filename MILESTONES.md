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
* [x] API contract (Appendix B format) in [`docs/api.md`](./docs/api.md) and ERD in [`docs/erd.md`](./docs/erd.md).
* [x] NestJS API organized with one module per resource (`AuthModule`, `QuizzesModule`, `SessionsModule`), each with its own controller, injectable service, and DTOs under `server/src/modules/`.
* [x] Prisma schema ([`server/prisma/schema.prisma`](./server/prisma/schema.prisma)), SQL migration ([`server/prisma/migrations/20261202000000_init/migration.sql`](./server/prisma/migrations/20261202000000_init/migration.sql)), and seed script ([`server/prisma/seed.ts`](./server/prisma/seed.ts)); PostgreSQL runs in Docker via [`docker-compose.yml`](./docker-compose.yml).
* [x] Full CRUD endpoints for Users/Auth, Quizzes/Questions, and Game Sessions with server-side validation.
* [x] Correct HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`) and consistent NestJS error JSON.

### M2 Explain: Why did you choose this relation (1-N or N-N) between two of your entities?
1. **One-to-Many (`Quiz` 1 → N `Question`):** Every `Question` belongs exclusively to a single `Quiz` via `quizId` with `ON DELETE CASCADE`. Because quiz questions are tightly authored for a specific quiz's topic, timing, and ordering (`orderIndex`), a 1-N relation keeps queries simple, prevents orphaned questions when a quiz is deleted, and avoids unnecessary join-table complexity.
2. **Many-to-Many via Join Entity (`User` N ↔ N `Team` through `TeamMember`):** A single student (`User`) participates in many teams across different game sessions over a semester, and each `Team` holds multiple students. Using an explicit `TeamMember` join entity (rather than a bare array of user IDs) allows us to store match-specific attributes directly on the relationship—specifically `individualScore` (used to calculate the Top Individual MVPs on the post-game podium) and `isOnline` connection status.
