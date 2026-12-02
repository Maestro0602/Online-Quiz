import { Injectable } from '@nestjs/common';
import { store } from '../../data/store.js';
import { dbSaveSession } from '../../db/index.js';
import { GameSession } from '@quizchaos/shared';

@Injectable()
export class SessionsService {
  findByRoomCode(roomCode: string): GameSession | undefined {
    return store.sessions.get(roomCode);
  }

  save(session: GameSession): GameSession {
    store.sessions.set(session.room_code, session);
    void dbSaveSession(session);
    return session;
  }
}
