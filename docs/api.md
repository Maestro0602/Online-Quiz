# API Contract — `qiuizez` Collaborative Team Quiz Platform

Base URL: `/api`

## Consistent Error Format (All Endpoints)

```json
{
  "statusCode": 400,
  "message": ["Quiz title is required"],
  "error": "Bad Request"
}
```

## Endpoints

| Method | Path | Who can call | Request body | Success | Errors |
| :--- | :--- | :--- | :--- | :--- | :--- |
| GET | `/api/health` | anyone | - | `200 { status, framework, timestamp }` | - |
| GET | `/api/auth/demo-users` | anyone | - | `200 { users: User[] }` | - |
| POST | `/api/auth/register` | anyone | `{ name, email, password, role?, avatar?, host_code? }` | `201 { user, token }` | `400, 409` |
| POST | `/api/auth/login` | anyone | `{ email, password }` | `200 { user, token }` | `400, 401` |
| POST | `/api/auth/demo-login` | anyone | `{ user_id }` | `200 { user, token }` | `404` |
| GET | `/api/quizzes` | anyone | Query: `?instructor_id=` | `200 { quizzes: Quiz[] }` | - |
| GET | `/api/quizzes/:id` | anyone | - | `200 { quiz: Quiz }` | `404` |
| POST | `/api/quizzes` | `instructor`, `teacher` | `{ title, description?, instructor_id, is_published?, questions[] }` | `201 { quiz: Quiz }` | `400, 401, 403` |
| PUT | `/api/quizzes/:id` | `instructor`, `teacher` | `{ title?, description?, is_published?, questions? }` | `200 { quiz: Quiz }` | `400, 401, 403, 404` |
| POST | `/api/quizzes/:id/publish` | `instructor`, `teacher` | - | `200 { quiz: Quiz }` | `401, 403, 404` |
| DELETE | `/api/quizzes/:id` | `instructor`, `teacher` | - | `200 { success, message }` | `401, 403, 404` |
| POST | `/api/sessions` | `instructor`, `teacher`, `host` | `{ quiz_id, team_count?, host_user_id? }` | `201 { session: GameSession }` | `401, 403, 404` |
| GET | `/api/sessions/:roomCode` | anyone | - | `200 { session: GameSession }` | `404` |
| POST | `/api/sessions/:roomCode/join` | anyone (signed in or guest nickname) | `{ user_id, user_name, avatar? }` | `200 { session, team, member, rejoined }` | `400, 401, 404` |
| POST | `/api/sessions/:roomCode/start` | `instructor`, `teacher`, `host` | - | `200 { session: GameSession }` | `400, 401, 403, 404` |
| POST | `/api/sessions/:roomCode/next` | `instructor`, `teacher`, `host` | - | `200 { session: GameSession }` | `400, 401, 403, 404` |
| POST | `/api/sessions/:roomCode/end` | `instructor`, `teacher`, `host` | - | `200 { session: GameSession }` | `401, 403, 404` |
| GET | `/api/sessions/:roomCode/summary` | anyone | - | `200 GameSummary` | `404` |

## Real-Time WebSocket Events (Socket.IO — Stretch Feature)

| Event | Direction | Payload | Purpose |
| :--- | :--- | :--- | :--- |
| `session:join` | Client → Server | `{ room_code, user_id, role? }` | Join Socket.IO room and sync current `GameSession` |
| `session:add_player` | Host → Server | `{ room_code, user_name, avatar? }` | Manually add a participant to the smallest team |
| `session:remove_player` | Host → Server | `{ room_code, member_id }` | Remove a participant from the lobby |
| `session:set_team_count` | Host → Server | `{ room_code, team_count }` | Resize teams (`2`–`4`) and redistribute members |
| `session:randomize_teams` | Host → Server | `{ room_code }` | Fisher–Yates shuffle across teams (Spin Wheel) |
| `session:start` / `session:next_question` / `session:show_result` / `session:end` | Host → Server | `{ room_code }` | Drive live game stages (`lobby` → `question_active` → `question_result` → `ended`) |
| `player:submit_answer` | Student → Server | `{ room_code, user_id, question_id, selected_option_index, time_remaining }` | Submit answer, compute speed points, emit teammate pick & check unanimous `+100 pts` Team Sync Bonus |
| `question:progress` | Server → Room | `{ answers_received, total_players }` | Live Host submission counter |
| `team:member_picked` | Server → Room | `{ team_id, user_id, user_name, avatar, selected_option_index }` | Live teammate choice chips on answer buttons |
| `team:sync_bonus` | Server → Room | `{ team_id, team_name, bonus_points, updated_team_score }` | Unanimous team accuracy bonus (`+100 pts`) |
