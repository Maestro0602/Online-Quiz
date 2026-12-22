import { Controller, Get, Post, Body, Res, HttpStatus, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import { store } from '../data/store.js';
import { dbSaveUser } from '../db/index.js';
import { User, UserRole } from '@quizchaos/shared';
import { hashPassword, verifyPassword, encryptEmail, decryptEmail } from '../utils/crypto.js';
import { signJwt } from '../utils/jwt.js';
import { DemoLoginDto, LoginDto, RegisterDto } from '../modules/auth/auth.dto.js';
import { ClientIpThrottlerGuard } from '../guards/client-ip-throttler.guard.js';
import { dtoPipe } from '../app.setup.js';

const VALID_ROLES = ['instructor', 'teacher', 'student', 'user'];
const HOST_INVITE_CODE =
  process.env.HOST_INVITE_CODE || (process.env.NODE_ENV === 'production' ? '' : 'QUIZHOST');
const SEEDED_DEMO_USER_IDS = new Set([
  'u-inst-1',
  'u-inst-2',
  'u-stud-1',
  'u-stud-2',
  'u-stud-3',
  'u-stud-4'
]);

@ApiTags('Auth')
@Controller('api/auth')
export class AuthController {
  @Get('demo-users')
  @ApiOperation({ summary: 'List seeded demo accounts (empty in production)' })
  getDemoUsers() {
    if (process.env.NODE_ENV === 'production') {
      return { users: [], demo_enabled: false };
    }
    const users = Array.from(store.users.values())
      .filter(u => SEEDED_DEMO_USER_IDS.has(u.id))
      .map(u => ({
        id: u.id,
        name: u.name,
        email: decryptEmail(u.email),
        role: u.role,
        avatar: u.avatar
      }));
    return { users, demo_enabled: true };
  }

  @Post('login')
  @ApiOperation({ summary: 'Sign in with email and password' })
  @UseGuards(ClientIpThrottlerGuard)
  login(@Body(dtoPipe(LoginDto)) body: LoginDto, @Res() res: Response) {
    const { email, password } = body;

    if (!email || !password) {
      return res.status(HttpStatus.BAD_REQUEST).json({ error: 'Email and password are required' });
    }

    const normalizedInput = email.toLowerCase().trim();
    const user = Array.from(store.users.values()).find(
      u => decryptEmail(u.email).toLowerCase() === normalizedInput
    );

    if (!user || !user.password || !verifyPassword(password, user.password)) {
      return res.status(HttpStatus.UNAUTHORIZED).json({ error: 'Invalid email or password' });
    }

    const { password: _, ...userSafe } = user;
    const token = signJwt({ sub: user.id, role: user.role, name: user.name });
    return res.status(HttpStatus.OK).json({
      user: { ...userSafe, email: decryptEmail(user.email) },
      token
    });
  }

  @Post('demo-login')
  @ApiOperation({ summary: 'Sign in as a seeded demo user (disabled in production)' })
  demoLogin(@Body(dtoPipe(DemoLoginDto)) body: DemoLoginDto, @Res() res: Response) {
    if (process.env.NODE_ENV === 'production') {
      return res.status(HttpStatus.FORBIDDEN).json({ error: 'Demo login is disabled in production' });
    }
    if (!body.user_id || !SEEDED_DEMO_USER_IDS.has(body.user_id)) {
      return res.status(HttpStatus.FORBIDDEN).json({ error: 'Demo login is restricted to seeded demo accounts' });
    }
    const user = store.users.get(body.user_id);
    if (!user) {
      return res.status(HttpStatus.NOT_FOUND).json({ error: 'Demo user not found' });
    }
    const { password: _, ...userSafe } = user;
    const token = signJwt({ sub: user.id, role: user.role, name: user.name });
    return res.status(HttpStatus.OK).json({
      user: { ...userSafe, email: decryptEmail(user.email) },
      token
    });
  }

  @Post('register')
  @ApiOperation({ summary: 'Register a new user account' })
  @UseGuards(ClientIpThrottlerGuard)
  register(@Body(dtoPipe(RegisterDto)) body: RegisterDto, @Res() res: Response) {
    const { name, email, password, role, avatar, host_code } = body;

    if (!name || !email || !password) {
      return res.status(HttpStatus.BAD_REQUEST).json({ error: 'Name, email, and password are required' });
    }

    const isSecretHost = !!(HOST_INVITE_CODE && host_code && host_code.trim() === HOST_INVITE_CODE);
    const assignedRole: UserRole = isSecretHost
      ? 'host'
      : ((role && VALID_ROLES.includes(role) ? role : 'user') as UserRole);

    const normalizedEmail = email.trim().toLowerCase();
    const existing = Array.from(store.users.values()).find(
      u => decryptEmail(u.email).toLowerCase() === normalizedEmail
    );

    if (existing) {
      return res.status(HttpStatus.CONFLICT).json({ error: 'User with this email already exists' });
    }

    const defaultAvatar = name.substring(0, 2).toUpperCase();

    const newUser: User = {
      id: `u-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      name: name.trim(),
      email: encryptEmail(normalizedEmail),
      role: assignedRole,
      password: hashPassword(password),
      avatar: avatar || defaultAvatar
    };

    store.users.set(newUser.id, newUser);
    void dbSaveUser(newUser);

    const { password: _, ...userSafe } = newUser;
    const token = signJwt({ sub: newUser.id, role: newUser.role, name: newUser.name });
    return res.status(HttpStatus.CREATED).json({
      user: { ...userSafe, email: normalizedEmail },
      token
    });
  }
}
