import { Module } from '@nestjs/common';
import { SessionsController } from '../../routes/sessions.js';
import { GameGateway } from '../../socket/handler.js';
import { SessionsService } from './sessions.service.js';

@Module({
  controllers: [SessionsController],
  providers: [SessionsService, GameGateway],
  exports: [SessionsService]
})
export class SessionsModule {}
