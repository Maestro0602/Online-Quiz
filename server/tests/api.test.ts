import 'reflect-metadata';
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { verifyJwt } from '../src/utils/jwt.js';

describe('NestJS REST API Integration & JWT Role Guards', () => {
  let app: NestExpressApplication;
  let baseUrl = '';
  let instructorToken = '';
  let demoInstToken = '';
  let hostToken = '';
  let studentToken = '';

  before(async () => {
    app = await NestFactory.create<NestExpressApplication>(AppModule, { logger: false });
    configureApp(app);
    await app.listen(0);
    const addr = app.getHttpServer().address();
    const port = typeof addr === 'object' && addr ? addr.port : 3001;
    baseUrl = `http://127.0.0.1:${port}`;
  });

  after(async () => {
    await app.close();
  });

  it('GET /api/health returns ok', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.status, 'ok');
  });

  it('GET /api/docs-json exposes Swagger OpenAPI specification', async () => {
    const res = await fetch(`${baseUrl}/api/docs-json`);
    assert.equal(res.status, 200);
    const doc = await res.json();
    assert.ok(String(doc.openapi).startsWith('3.'));
    assert.equal(doc.info?.title, 'qiuizez API');
    assert.ok(doc.paths?.['/api/health']);
    assert.ok(doc.paths?.['/api/auth/login']);
    assert.ok(doc.paths?.['/api/quizzes']);
    assert.ok(doc.paths?.['/api/sessions']);
  });

  it('Auth register, secret host code, demo-login, and JWT signing work', async () => {
    const ts = Date.now();
    const teacherEmail = `teacher-${ts}@university.edu`;
    const hostEmail = `casualhost-${ts}@gmail.com`;
    const studentEmail = `student-${ts}@university.edu`;

    // Missing password should fail
    const badReg = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Test User', email: teacherEmail })
    });
    assert.equal(badReg.status, 400);

    // Register teacher -> signed JWT
    const reg = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Test Teacher',
        email: teacherEmail,
        password: 'MyPassword123',
        role: 'teacher'
      })
    });
    assert.equal(reg.status, 201);
    const regData = await reg.json();
    assert.equal(regData.user.role, 'teacher');
    assert.ok(regData.token.split('.').length === 3);
    const verified = verifyJwt(regData.token);
    assert.equal(verified?.role, 'teacher');
    instructorToken = regData.token;

    // Duplicate email rejected
    const dup = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Duplicate',
        email: teacherEmail,
        password: 'MyPassword123',
        role: 'student'
      })
    });
    assert.equal(dup.status, 409);

    // Register secret host role using QUIZHOST invite code
    const hostReg = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Trivia Night Host',
        email: hostEmail,
        password: 'HostPassword123',
        role: 'user',
        host_code: 'QUIZHOST'
      })
    });
    assert.equal(hostReg.status, 201);
    const hostData = await hostReg.json();
    assert.equal(hostData.user.role, 'host');
    hostToken = hostData.token;

    // Register normal student
    const stuReg = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Normal Student',
        email: studentEmail,
        password: 'StuPassword123',
        role: 'student'
      })
    });
    assert.equal(stuReg.status, 201);
    const stuData = await stuReg.json();
    studentToken = stuData.token;

    // Passwordless login rejected (400)
    const noPassLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: teacherEmail })
    });
    assert.equal(noPassLogin.status, 400);

    // Wrong password rejected
    const badLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: teacherEmail, password: 'WrongPassword' })
    });
    assert.equal(badLogin.status, 401);

    // Valid login returns signed JWT
    const goodLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: teacherEmail, password: 'MyPassword123' })
    });
    assert.equal(goodLogin.status, 200);
    const loginData = await goodLogin.json();
    assert.ok(verifyJwt(loginData.token)?.sub === regData.user.id);

    // Demo users endpoint excludes newly registered non-demo accounts
    const demoUsersRes = await fetch(`${baseUrl}/api/auth/demo-users`);
    assert.equal(demoUsersRes.status, 200);
    const demoUsersData = await demoUsersRes.json();
    assert.ok(demoUsersData.users.every((u: { id: string }) => u.id !== regData.user.id));

    // Demo login rejects non-demo user IDs (403)
    const nonDemoLogin = await fetch(`${baseUrl}/api/auth/demo-login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: regData.user.id })
    });
    assert.equal(nonDemoLogin.status, 403);

    // Demo login returns signed JWT for seeded demo account
    const demoRes = await fetch(`${baseUrl}/api/auth/demo-login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: 'u-inst-1' })
    });
    assert.equal(demoRes.status, 200);
    const demoData = await demoRes.json();
    assert.equal(verifyJwt(demoData.token)?.role, 'instructor');
    demoInstToken = demoData.token;
  });

  it('JWT Role Guards enforce 401 (no/bad token) and 403 (student/host on quiz writes)', async () => {
    const sampleQuiz = {
      title: 'Guarded Quiz',
      description: 'Testing guards',
      questions: [
        {
          prompt: '2 + 2 = ?',
          options: ['4', '5'],
          correct_option_index: 0
        }
      ]
    };

    // No token -> 401
    const noToken = await fetch(`${baseUrl}/api/quizzes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(sampleQuiz)
    });
    assert.equal(noToken.status, 401);

    // Tampered token -> 401
    const tampered = await fetch(`${baseUrl}/api/quizzes`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${instructorToken}tampered`
      },
      body: JSON.stringify(sampleQuiz)
    });
    assert.equal(tampered.status, 401);

    // Student token -> 403 on quiz creation AND 403 on session launch
    const stuQuiz = await fetch(`${baseUrl}/api/quizzes`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${studentToken}`
      },
      body: JSON.stringify(sampleQuiz)
    });
    assert.equal(stuQuiz.status, 403);

    const stuSession = await fetch(`${baseUrl}/api/sessions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${studentToken}`
      },
      body: JSON.stringify({ quiz_id: 'quiz-cs-101', team_count: 2 })
    });
    assert.equal(stuSession.status, 403);

    // Secret host token -> 403 on quiz creation, 201 on session launch!
    const hostQuiz = await fetch(`${baseUrl}/api/quizzes`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${hostToken}`
      },
      body: JSON.stringify(sampleQuiz)
    });
    assert.equal(hostQuiz.status, 403);

    const hostSession = await fetch(`${baseUrl}/api/sessions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${hostToken}`
      },
      body: JSON.stringify({ quiz_id: 'quiz-cs-101', team_count: 2 })
    });
    assert.equal(hostSession.status, 201);
  });

  it('Quiz CRUD supports True/False options, code_snippet, image_url, and publish toggle with instructor JWT', async () => {
    const createRes = await fetch(`${baseUrl}/api/quizzes`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${instructorToken}`
      },
      body: JSON.stringify({
        title: 'Automated Test Quiz',
        description: 'Testing rich question fields',
        is_published: false,
        questions: [
          {
            prompt: 'Is TypeScript statically typed?',
            options: ['True', 'False'],
            correct_option_index: 0,
            base_points: 1000,
            time_limit_seconds: 15,
            code_snippet: 'const x: number = 42;',
            image_url: 'https://example.com/ts.png'
          }
        ]
      })
    });
    assert.equal(createRes.status, 201);
    const { quiz } = await createRes.json();
    assert.equal(quiz.title, 'Automated Test Quiz');
    assert.equal(quiz.questions[0].options.length, 2);
    assert.equal(quiz.questions[0].code_snippet, 'const x: number = 42;');
    assert.equal(quiz.questions[0].image_url, 'https://example.com/ts.png');

    // Toggle publish
    const pubRes = await fetch(`${baseUrl}/api/quizzes/${quiz.id}/publish`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${instructorToken}` }
    });
    assert.equal(pubRes.status, 200);
    const pubData = await pubRes.json();
    assert.equal(pubData.quiz.is_published, true);

    // Delete quiz
    const delRes = await fetch(`${baseUrl}/api/quizzes/${quiz.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${instructorToken}` }
    });
    assert.equal(delRes.status, 200);
  });

  it('Sessions create room, auto-balance players across teams, and return summary', async () => {
    const createRes = await fetch(`${baseUrl}/api/sessions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${instructorToken}`
      },
      body: JSON.stringify({
        quiz_id: 'quiz-cs-101',
        team_count: 4
      })
    });
    assert.equal(createRes.status, 201);
    const { session } = await createRes.json();
    assert.equal(session.teams.length, 4);

    for (let i = 1; i <= 4; i++) {
      const joinRes = await fetch(`${baseUrl}/api/sessions/${session.room_code}/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: `test-stu-${i}`,
          user_name: `Student ${i}`,
          avatar: `S${i}`
        })
      });
      assert.equal(joinRes.status, 200);
    }

    const summaryRes = await fetch(`${baseUrl}/api/sessions/${session.room_code}/summary`);
    assert.equal(summaryRes.status, 200);
    const summary = await summaryRes.json();
    assert.equal(summary.total_participants, 4);
    assert.ok(summary.teams.every((t: { members: unknown[] }) => t.members.length === 1));
  });

  it('Ownership checks prevent cross-teacher quiz IDOR and cross-host session control', async () => {
    const teacher2Reg = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Other Teacher',
        email: `other-teacher-${Date.now()}@university.edu`,
        password: 'OtherPassword123',
        role: 'teacher'
      })
    });
    assert.equal(teacher2Reg.status, 201);
    const { token: teacher2Token } = await teacher2Reg.json();

    // Teacher 1 creates a quiz
    const createQuizRes = await fetch(`${baseUrl}/api/quizzes`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${instructorToken}`
      },
      body: JSON.stringify({
        title: 'Teacher 1 Private Quiz',
        description: 'Ownership test',
        questions: [{ prompt: '1+1?', options: ['2', '3'], correct_option_index: 0 }]
      })
    });
    assert.equal(createQuizRes.status, 201);
    const { quiz } = await createQuizRes.json();

    // Teacher 2 cannot update, publish, or delete Teacher 1's quiz
    const otherUpdate = await fetch(`${baseUrl}/api/quizzes/${quiz.id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${teacher2Token}`
      },
      body: JSON.stringify({ title: 'Hijacked Title' })
    });
    assert.equal(otherUpdate.status, 403);

    const otherPublish = await fetch(`${baseUrl}/api/quizzes/${quiz.id}/publish`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${teacher2Token}` }
    });
    assert.equal(otherPublish.status, 403);

    const otherDelete = await fetch(`${baseUrl}/api/quizzes/${quiz.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${teacher2Token}` }
    });
    assert.equal(otherDelete.status, 403);

    // Teacher 1 creates a session; another host cannot start or end it
    const createSessionRes = await fetch(`${baseUrl}/api/sessions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${instructorToken}`
      },
      body: JSON.stringify({ quiz_id: 'quiz-cs-101', team_count: 2 })
    });
    assert.equal(createSessionRes.status, 201);
    const { session } = await createSessionRes.json();

    const otherStart = await fetch(`${baseUrl}/api/sessions/${session.room_code}/start`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${hostToken}` }
    });
    assert.equal(otherStart.status, 403);

    const otherEnd = await fetch(`${baseUrl}/api/sessions/${session.room_code}/end`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${hostToken}` }
    });
    assert.equal(otherEnd.status, 403);

    // Owner can end their own session and delete their own quiz
    const ownerEnd = await fetch(`${baseUrl}/api/sessions/${session.room_code}/end`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${instructorToken}` }
    });
    assert.equal(ownerEnd.status, 200);

    const ownerDelete = await fetch(`${baseUrl}/api/quizzes/${quiz.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${instructorToken}` }
    });
    assert.equal(ownerDelete.status, 200);
  });

  it('Hides correct_option_index from unauthenticated quiz reads and active game sessions', async () => {
    // Public GET /api/quizzes/:id omits correct_option_index
    const publicQuizRes = await fetch(`${baseUrl}/api/quizzes/quiz-cs-101`);
    assert.equal(publicQuizRes.status, 200);
    const { quiz: publicQuiz } = await publicQuizRes.json();
    assert.equal(publicQuiz.questions[0].correct_option_index, undefined);

    // Owner GET /api/quizzes/:id includes correct_option_index, non-owner instructor does not
    const ownerQuizRes = await fetch(`${baseUrl}/api/quizzes/quiz-cs-101`, {
      headers: { Authorization: `Bearer ${demoInstToken}` }
    });
    assert.equal(ownerQuizRes.status, 200);
    const { quiz: ownerQuiz } = await ownerQuizRes.json();
    assert.equal(typeof ownerQuiz.questions[0].correct_option_index, 'number');

    const nonOwnerQuizRes = await fetch(`${baseUrl}/api/quizzes/quiz-cs-101`, {
      headers: { Authorization: `Bearer ${instructorToken}` }
    });
    assert.equal(nonOwnerQuizRes.status, 200);
    const { quiz: nonOwnerQuiz } = await nonOwnerQuizRes.json();
    assert.equal(nonOwnerQuiz.questions[0].correct_option_index, undefined);

    // Unpublished quiz draft is hidden (404) from non-owners
    const draftRes = await fetch(`${baseUrl}/api/quizzes`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${instructorToken}`
      },
      body: JSON.stringify({
        title: 'Secret Draft Quiz',
        is_published: false,
        questions: [{ prompt: 'Draft Q?', options: ['Yes', 'No'], correct_option_index: 0 }]
      })
    });
    assert.equal(draftRes.status, 201);
    const { quiz: draftQuiz } = await draftRes.json();
    assert.equal(draftQuiz.questions[0].id, `q-${draftQuiz.id}-1`);

    const hiddenDraftRes = await fetch(`${baseUrl}/api/quizzes/${draftQuiz.id}`, {
      headers: { Authorization: `Bearer ${demoInstToken}` }
    });
    assert.equal(hiddenDraftRes.status, 404);

    await fetch(`${baseUrl}/api/quizzes/${draftQuiz.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${instructorToken}` }
    });

    // Start a session -> active question omits correct_option_index
    const createRes = await fetch(`${baseUrl}/api/sessions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${instructorToken}`
      },
      body: JSON.stringify({ quiz_id: 'quiz-cs-101', team_count: 2 })
    });
    const { session } = await createRes.json();

    const startRes = await fetch(`${baseUrl}/api/sessions/${session.room_code}/start`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${instructorToken}` }
    });
    assert.equal(startRes.status, 200);
    const startedData = await startRes.json();
    assert.equal(startedData.session.current_question.correct_option_index, undefined);

    const activeGetRes = await fetch(`${baseUrl}/api/sessions/${session.room_code}`);
    const activeData = await activeGetRes.json();
    assert.equal(activeData.session.current_question.correct_option_index, undefined);

    // Advance to question_result -> correct_option_index is revealed
    const revealRes = await fetch(`${baseUrl}/api/sessions/${session.room_code}/next`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${instructorToken}` }
    });
    assert.equal(revealRes.status, 200);
    const revealData = await revealRes.json();
    assert.equal(revealData.session.status, 'question_result');
    assert.equal(typeof revealData.session.current_question.correct_option_index, 'number');
  });

  it('Enforces DTO mass-assignment protection, safe image_url validation, helmet headers, and auth rate limiting', async () => {
    // Helmet security headers on GET /api/health
    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.headers.get('x-content-type-options'), 'nosniff');
    assert.ok(healthRes.headers.get('content-security-policy'));
    assert.equal(healthRes.headers.get('x-powered-by'), null);

    // Mass assignment rejected (400) via ValidationPipe forbidNonWhitelisted
    const massAssignQuiz = await fetch(`${baseUrl}/api/quizzes`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${instructorToken}`
      },
      body: JSON.stringify({
        title: 'Injected Owner Quiz',
        instructor_id: 'u-inst-1',
        questions: [{ prompt: 'Q1', options: ['A', 'B'], correct_option_index: 0 }]
      })
    });
    assert.equal(massAssignQuiz.status, 400);

    // Invalid image_url protocol rejected (400)
    const badUrlQuiz = await fetch(`${baseUrl}/api/quizzes`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${instructorToken}`
      },
      body: JSON.stringify({
        title: 'XSS Url Quiz',
        questions: [
          {
            prompt: 'Q1',
            options: ['A', 'B'],
            correct_option_index: 0,
            image_url: 'javascript:alert(1)'
          }
        ]
      })
    });
    assert.equal(badUrlQuiz.status, 400);

    // Login rate limiting eventually returns 429 Too Many Requests
    let gotTooManyRequests = false;
    for (let i = 0; i < 12; i++) {
      const res = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'nonexistent@university.edu', password: 'WrongPassword' })
      });
      if (res.status === 429) {
        gotTooManyRequests = true;
        break;
      }
    }
    assert.equal(gotTooManyRequests, true);
  });
});
