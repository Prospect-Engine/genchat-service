/**
 * CHATFORM CONTROLLER
 * ====================
 * REST API endpoints for chatform management.
 */

import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  Req,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ChatformService } from './chatform.service';
import {
  CreateChatformDto,
  UpdateChatformDto,
  SubmitChatformDto,
  GetSubmissionsDto,
} from './dto/chatform.dto';

@Controller('chatforms')
export class ChatformController {
  constructor(private readonly chatformService: ChatformService) {}

  // ============================================
  // CHATFORM CRUD ENDPOINTS
  // ============================================

  @Post()
  async createChatform(@Req() req: any, @Body() dto: CreateChatformDto) {
    const userId = req.headers['x-user-id'];
    const workspaceId = req.headers['x-workspace-id'];
    return this.chatformService.createChatform(userId, workspaceId, dto);
  }

  @Get()
  async getChatforms(@Req() req: any) {
    const userId = req.headers['x-user-id'];
    const workspaceId = req.headers['x-workspace-id'];
    return this.chatformService.getChatforms(userId, workspaceId);
  }

  @Get('stats')
  async getStats(@Req() req: any) {
    const userId = req.headers['x-user-id'];
    const workspaceId = req.headers['x-workspace-id'];
    return this.chatformService.getStats(userId, workspaceId);
  }

  @Get(':id')
  async getChatform(@Param('id') id: string) {
    return this.chatformService.getChatform(id);
  }

  @Put(':id')
  async updateChatform(@Param('id') id: string, @Body() dto: UpdateChatformDto) {
    return this.chatformService.updateChatform(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteChatform(@Param('id') id: string) {
    await this.chatformService.deleteChatform(id);
  }

  @Post(':id/duplicate')
  async duplicateChatform(@Param('id') id: string, @Req() req: any) {
    const userId = req.headers['x-user-id'];
    const workspaceId = req.headers['x-workspace-id'];
    return this.chatformService.duplicateChatform(id, userId, workspaceId);
  }

  // ============================================
  // SUBMISSION ENDPOINTS
  // ============================================

  @Get('submissions/all')
  async getAllSubmissions(@Req() req: any, @Query() query: GetSubmissionsDto) {
    const userId = req.headers['x-user-id'];
    const workspaceId = req.headers['x-workspace-id'];
    return this.chatformService.getSubmissions(userId, workspaceId, query);
  }

  @Get(':id/submissions')
  async getChatformSubmissions(
    @Param('id') id: string,
    @Req() req: any,
    @Query() query: GetSubmissionsDto,
  ) {
    const userId = req.headers['x-user-id'];
    const workspaceId = req.headers['x-workspace-id'];
    return this.chatformService.getSubmissions(userId, workspaceId, {
      ...query,
      chatformId: id,
    });
  }

  @Get('submissions/:submissionId')
  async getSubmission(@Param('submissionId') submissionId: string) {
    return this.chatformService.getSubmission(submissionId);
  }

  // ============================================
  // PUBLIC ENDPOINTS (for embedding)
  // ============================================

  @Get('public/:workspaceId/:slug')
  async getPublicChatform(
    @Param('workspaceId') workspaceId: string,
    @Param('slug') slug: string,
  ) {
    return this.chatformService.getChatformBySlug(slug, workspaceId);
  }

  @Post('public/submit')
  async submitChatform(@Body() dto: SubmitChatformDto) {
    return this.chatformService.submitChatform(dto);
  }
}
