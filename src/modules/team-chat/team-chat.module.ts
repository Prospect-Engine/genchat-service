/**
 * TEAM CHAT MODULE
 * =================
 * Module for team chat functionality.
 */

import { Module } from '@nestjs/common';
import { TeamChatController } from './team-chat.controller';
import { TeamChatService } from './team-chat.service';
import { TeamChatGateway } from './team-chat.gateway';

@Module({
  controllers: [TeamChatController],
  providers: [TeamChatService, TeamChatGateway],
  exports: [TeamChatService],
})
export class TeamChatModule {}
