import { Module, Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { ThrottlerModule } from '@nestjs/throttler';
import { AuthModule } from './modules/auth/auth.module.js';
import { QuizzesModule } from './modules/quizzes/quizzes.module.js';
import { SessionsModule } from './modules/sessions/sessions.module.js';

@ApiTags('Health')
@Controller('api/health')
export class HealthController {
  @Get()
  @ApiOperation({ summary: 'Check API server health' })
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
