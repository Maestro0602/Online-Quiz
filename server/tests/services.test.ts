import 'reflect-metadata';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { AuthService } from '../src/modules/auth/auth.service.js';
import { QuizzesService } from '../src/modules/quizzes/quizzes.service.js';
import { SessionsService } from '../src/modules/sessions/sessions.service.js';
import { verifyJwt } from '../src/utils/jwt.js';
import { GameSession, Quiz } from '@quizchaos/shared';

describe('Core NestJS Service Unit Tests', () => {
  it('AuthService registers hashed users, enforces secret host code, rejects duplicates, and returns uniform login errors', () => {
    const authService = new AuthService();
    const ts = Date.now();
    const email = `unit-user-${ts}@example.com`;
    const hostEmail = `unit-host-${ts}@example.com`;

    // Register normal user
    const reg = authService.registerUser({
      name: 'Unit User',
      email,
      password: 'StrongPassword123',
      role: 'teacher'
    });
    assert.ok('user' in reg && reg.user);
    assert.ok(reg.token);
    assert.equal(reg.user.role, 'teacher');
    assert.equal('password' in reg.user, false);
    assert.equal(verifyJwt(reg.token)?.sub, reg.user.id);

    // Duplicate email -> 409
    const dup = authService.registerUser({
      name: 'Dup User',
      email,
      password: 'StrongPassword123',
      role: 'student'
    });
    assert.ok('status' in dup && dup.status === 409);

    // Secret host code unlocks host role
    const hostReg = authService.registerUser({
      name: 'Unit Host',
      email: hostEmail,
      password: 'StrongPassword123',
      role: 'student',
      host_code: 'QUIZHOST'
    });
    assert.ok('user' in hostReg && hostReg.user);
    assert.equal(hostReg.user.role, 'host');

    // Missing password -> 400
    const noPass = authService.authenticate(email, '');
    assert.ok('status' in noPass && noPass.status === 400);

    // Wrong password & unknown email return identical 401 message (no enumeration)
    const wrongPass = authService.authenticate(email, 'WrongPassword');
    const unknownEmail = authService.authenticate(`missing-${ts}@example.com`, 'WrongPassword');
    assert.ok('status' in wrongPass && wrongPass.status === 401);
    assert.ok('status' in unknownEmail && unknownEmail.status === 401);
    assert.equal(wrongPass.error, unknownEmail.error);
    assert.equal(wrongPass.error, 'Invalid email or password');

    // Valid login succeeds and returns signed JWT
    const ok = authService.authenticate(email, 'StrongPassword123');
    assert.ok('token' in ok && ok.token);
    assert.equal(verifyJwt(ok.token)?.sub, reg.user.id);

    // Demo allowlist excludes newly registered non-demo users
    const demos = authService.listDemoUsers();
    assert.ok(demos.every(u => u.id !== reg.user.id));
    assert.equal(authService.demoAuthenticate(reg.user.id), null);
    const instDemo = authService.demoAuthenticate('u-inst-1');
    assert.ok(instDemo && verifyJwt(instDemo.token)?.role === 'instructor');
  });

  it('QuizzesService saves, filters by instructor, finds one, and removes quizzes', () => {
    const quizzesService = new QuizzesService();
    const quizId = `quiz-unit-${Date.now()}`;
    const ownerId = `inst-unit-${Date.now()}`;

    const sample: Quiz = {
      id: quizId,
      instructor_id: ownerId,
      instructor_name: 'Unit Instructor',
      title: 'Service Unit Test Quiz',
      description: 'Testing QuizzesService CRUD',
      is_published: false,
      questions: [
        {
          id: `q-${quizId}-1`,
          quiz_id: quizId,
          prompt: 'Is unit testing useful?',
          options: ['True', 'False'],
          correct_option_index: 0,
          base_points: 1000,
          time_limit_seconds: 15
        }
      ],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    const saved = quizzesService.save(sample);
    assert.equal(saved.id, quizId);
    assert.equal(quizzesService.findOne(quizId)?.title, 'Service Unit Test Quiz');

    const owned = quizzesService.findAll(ownerId);
    assert.equal(owned.length, 1);
    assert.equal(owned[0].id, quizId);

    assert.equal(quizzesService.remove(quizId), true);
    assert.equal(quizzesService.findOne(quizId), undefined);
    assert.equal(quizzesService.remove(quizId), false);
  });

  it('SessionsService saves and retrieves game sessions by room code', () => {
    const sessionsService = new SessionsService();
    const roomCode = `U${Date.now().toString().slice(-5)}`;

    assert.equal(sessionsService.findByRoomCode('NOPE99'), undefined);

    const session: GameSession = {
      id: `sess-${roomCode}`,
      quiz_id: 'quiz-cs-101',
      quiz_title: 'CS 101',
      room_code: roomCode,
      status: 'lobby',
      team_count: 2,
      teams: [],
      current_question_index: -1,
      total_questions: 5,
      host_user_id: 'u-inst-1',
      created_at: new Date().toISOString()
    };

    const saved = sessionsService.save(session);
    assert.equal(saved.room_code, roomCode);
    assert.equal(sessionsService.findByRoomCode(roomCode)?.id, session.id);
  });
});
