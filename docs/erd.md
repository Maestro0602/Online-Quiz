# Entity-Relationship Diagram (ERD) — `qiuizez`

## Relational Diagram (PostgreSQL / Prisma)

```mermaid
erDiagram
    User ||--o{ Quiz : "creates (1:N)"
    User ||--o{ TeamMember : "participates via (1:N)"
    Quiz ||--o{ Question : "contains (1:N)"
    Quiz ||--o{ GameSession : "spawns (1:N)"
    GameSession ||--o{ Team : "divides into (1:N)"
    Team ||--o{ TeamMember : "has members (1:N)"

    User {
        string id PK
        string name
        string email UK
        string role "instructor | teacher | host | student | user"
        string password "scrypt salted hash"
        string avatar
        datetime createdAt
    }

    Quiz {
        string id PK
        string instructorId FK
        string instructorName
        string title
        string description
        boolean isPublished
        datetime createdAt
        datetime updatedAt
    }

    Question {
        string id PK
        string quizId FK
        string prompt
        string[] options "2 to 4 choices"
        int correctOptionIndex
        int basePoints
        int timeLimitSeconds
        string codeSnippet "optional"
        string imageUrl "optional"
        int orderIndex
    }

    GameSession {
        string id PK
        string quizId FK
        string quizTitle
        string roomCode UK "6-digit PIN"
        string status "lobby | question_active | question_result | ended"
        int teamCount "2 to 4"
        int currentQuestionIndex
        int totalQuestions
        string hostUserId
        boolean isLocked
        datetime createdAt
    }

    Team {
        string id PK
        string sessionId FK
        string name
        string color
        string badge
        int totalScore
    }

    TeamMember {
        string id PK
        string userId FK
        string userName
        string teamId FK
        int individualScore
        boolean isOnline
        string avatar
    }
```

## Entity Summary & Relations

| Entity | Primary Key | Foreign Keys | Key Relations |
| :--- | :--- | :--- | :--- |
| **`User`** | `id` | - | **1:N** with `Quiz` (an instructor owns many quizzes); **1:N** with `TeamMember` (a user joins many game teams over time). |
| **`Quiz`** | `id` | `instructorId` → `User.id` | Belongs to 1 `User`; **1:N** with `Question` (`ON DELETE CASCADE`); **1:N** with `GameSession`. |
| **`Question`** | `id` | `quizId` → `Quiz.id` | Belongs to 1 `Quiz`; ordered by `orderIndex`; supports 2–4 `options`, optional `codeSnippet`, and `imageUrl`. |
| **`GameSession`** | `id` | `quizId` → `Quiz.id` | References 1 `Quiz`; unique 6-digit `roomCode`; **1:N** with `Team`. |
| **`Team`** | `id` | `sessionId` → `GameSession.roomCode` | Belongs to 1 `GameSession`; **1:N** with `TeamMember`. |
| **`TeamMember`** | `id` | `userId` → `User.id`, `teamId` → `Team.id` | Join entity implementing **N:N** between `User` and `Team` while storing per-match `individualScore` and `isOnline` status. |
