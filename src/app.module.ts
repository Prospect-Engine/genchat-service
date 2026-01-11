/**
 * GENCHAT APP MODULE
 * ==================
 * Root module for GenChat service.
 */

import { Module, MiddlewareConsumer, NestModule } from '@nestjs/common';
import { AuthMiddleware } from '../../shared';

import { ChatbotsModule } from './modules/chatbots/chatbots.module';
import { ConversationsModule } from './modules/conversations/conversations.module';
import { QualificationModule } from './modules/qualification/qualification.module';
import { SurveysModule } from './modules/surveys/surveys.module';
import { TeamChatModule } from './modules/team-chat/team-chat.module';
import { SchedulingModule } from './modules/scheduling/scheduling.module';

@Module({
  imports: [
    ChatbotsModule,
    ConversationsModule,
    QualificationModule,
    SurveysModule,
    TeamChatModule,
    SchedulingModule,
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(AuthMiddleware).forRoutes('*');
  }
}
