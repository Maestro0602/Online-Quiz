import { Module, Controller, Get } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';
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
  imports: [
    ThrottlerModule.forRoot([
      {
        ttl: 60_000,
        limit: Number(process.env.AUTH_RATE_LIMIT || 10)
      }
    ]),
    AuthModule,
    QuizzesModule,
    SessionsModule
  ],
  controllers: [HealthController]
})
export class AppModule {}
