import { Injectable } from '@nestjs/common';
import { store } from '../../data/store.js';
import { dbSaveUser } from '../../db/index.js';
import { User, UserRole } from '@quizchaos/shared';
import { hashPassword, verifyPassword, encryptEmail, decryptEmail } from '../../utils/crypto.js';
import { signJwt } from '../../utils/jwt.js';
import { RegisterDto } from './auth.dto.js';

const VALID_ROLES = ['instructor', 'teacher', 'student', 'user'];
const HOST_INVITE_CODE = process.env.HOST_INVITE_CODE || 'QUIZHOST';

@Injectable()
export class AuthService {
  listDemoUsers() {
    return Array.from(store.users.values()).map(u => ({
      id: u.id,
      name: u.name,
      email: decryptEmail(u.email),
      role: u.role,
      avatar: u.avatar
    }));
  }

  authenticate(email: string, password?: string) {
    const normalizedInput = email.toLowerCase().trim();
    const user = Array.from(store.users.values()).find(
      u => decryptEmail(u.email).toLowerCase() === normalizedInput
    );
    if (!user) return { error: 'User not found with this email', status: 401 as const };
    if (password && user.password && !verifyPassword(password, user.password)) {
      return { error: 'Invalid password', status: 401 as const };
    }
    const { password: _, ...userSafe } = user;
    const token = signJwt({ sub: user.id, role: user.role, name: user.name });
    return { user: { ...userSafe, email: decryptEmail(user.email) }, token };
  }

  demoAuthenticate(userId: string) {
    const user = store.users.get(userId);
    if (!user) return null;
    const { password: _, ...userSafe } = user;
    const token = signJwt({ sub: user.id, role: user.role, name: user.name });
    return { user: { ...userSafe, email: decryptEmail(user.email) }, token };
  }

  registerUser(dto: RegisterDto) {
    const { name, email, password, role, avatar, host_code } = dto;
    if (!name || !email || !password) {
      return { error: 'Name, email, and password are required', status: 400 as const };
    }
    const normalizedEmail = email.trim().toLowerCase();
    const existing = Array.from(store.users.values()).find(
      u => decryptEmail(u.email).toLowerCase() === normalizedEmail
    );
    if (existing) {
      return { error: 'User with this email already exists', status: 409 as const };
    }

    const isSecretHost = !!(host_code && host_code.trim() === HOST_INVITE_CODE);
    const assignedRole: UserRole = isSecretHost
      ? 'host'
      : ((role && VALID_ROLES.includes(role) ? role : 'user') as UserRole);

    const newUser: User = {
      id: `u-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      name: name.trim(),
      email: encryptEmail(normalizedEmail),
      role: assignedRole,
      password: hashPassword(password),
      avatar: avatar || name.substring(0, 2).toUpperCase()
    };

    store.users.set(newUser.id, newUser);
    void dbSaveUser(newUser);

    const { password: _, ...userSafe } = newUser;
    const token = signJwt({ sub: newUser.id, role: newUser.role, name: newUser.name });
    return { user: { ...userSafe, email: normalizedEmail }, token };
  }
}
