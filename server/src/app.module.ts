import { Module, Controller, Get } from '@nestjs/common';
import { AuthModule } from './modules/auth/auth.module.js';
import { QuizzesModule } from './modules/quizzes/quizzes.module.js';
import { SessionsModule } from './modules/sessions/sessions.module.js';

@Controller('api/health')
export class HealthController {
  @Get()
  getHealth() {
    return {
      status: 'ok',
      framework: 'NestJS',
      timestamp: new Date().toISOString()
    };
  }
}

@Module({
  imports: [AuthModule, QuizzesModule, SessionsModule],
  controllers: [HealthController]
})
export class AppModule {}
