import { Module } from '@nestjs/common';
import { QuizzesController } from '../../routes/quizzes.js';
import { QuizzesService } from './quizzes.service.js';

@Module({
  controllers: [QuizzesController],
  providers: [QuizzesService],
  exports: [QuizzesService]
})
export class QuizzesModule {}
