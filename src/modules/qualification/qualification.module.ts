/**
 * QUALIFICATION MODULE
 * ====================
 * Module for AI-powered lead qualification chatforms.
 */

import { Module } from '@nestjs/common';
import { ChatformController } from './chatform.controller';
import { ChatformService } from './chatform.service';

@Module({
  controllers: [ChatformController],
  providers: [ChatformService],
  exports: [ChatformService],
})
export class QualificationModule {}
