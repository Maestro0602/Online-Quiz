import { Injectable } from '@nestjs/common';
import { store } from '../../data/store.js';
import { dbSaveQuiz, dbDeleteQuiz } from '../../db/index.js';
import { Quiz } from '@quizchaos/shared';

@Injectable()
export class QuizzesService {
  findAll(instructorId?: string): Quiz[] {
    const all = Array.from(store.quizzes.values());
    return instructorId ? all.filter(q => q.instructor_id === instructorId) : all;
  }

  findOne(id: string): Quiz | undefined {
    return store.quizzes.get(id);
  }

  save(quiz: Quiz): Quiz {
    store.quizzes.set(quiz.id, quiz);
    void dbSaveQuiz(quiz);
    return quiz;
  }

  remove(id: string): boolean {
    if (!store.quizzes.has(id)) return false;
    store.quizzes.delete(id);
    void dbDeleteQuiz(id);
    return true;
  }
}
