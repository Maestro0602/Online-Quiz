import { Module } from '@nestjs/common';
import { AuthController } from '../../routes/auth.js';
import { AuthService } from './auth.service.js';

@Module({
  controllers: [AuthController],
  providers: [AuthService],
  exports: [AuthService]
})
export class AuthModule {}
