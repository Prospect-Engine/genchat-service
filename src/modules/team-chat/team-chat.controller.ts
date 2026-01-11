/**
 * TEAM CHAT CONTROLLER
 * =====================
 * REST API endpoints for team chat.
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
} from '@nestjs/common';
import { TeamChatService } from './team-chat.service';
import {
  CreateChannelDto,
  UpdateChannelDto,
  CreateDirectMessageDto,
  AddChannelMemberDto,
} from './dto/channel.dto';
import {
  SendMessageDto,
  UpdateMessageDto,
  GetMessagesDto,
  SearchMessagesDto,
} from './dto/message.dto';

interface AuthenticatedRequest {
  user: {
    id: string;
    workspaceId: string;
  };
}

@Controller('team-chat')
export class TeamChatController {
  constructor(private readonly teamChatService: TeamChatService) {}

  // ============================================
  // CHANNEL ENDPOINTS
  // ============================================

  @Get('channels')
  async getChannels(@Req() req: AuthenticatedRequest) {
    const channels = await this.teamChatService.getChannels(
      req.user.workspaceId,
      req.user.id,
    );
    const directMessages = await this.teamChatService.getDirectMessages(
      req.user.workspaceId,
      req.user.id,
    );
    return { channels, directMessages };
  }

  @Get('channels/:channelId')
  async getChannel(@Param('channelId') channelId: string) {
    return this.teamChatService.getChannel(channelId);
  }

  @Post('channels')
  async createChannel(
    @Req() req: AuthenticatedRequest,
    @Body() dto: CreateChannelDto,
  ) {
    return this.teamChatService.createChannel(
      req.user.workspaceId,
      req.user.id,
      dto,
    );
  }

  @Post('channels/direct')
  async createDirectMessage(
    @Req() req: AuthenticatedRequest,
    @Body() dto: CreateDirectMessageDto,
  ) {
    return this.teamChatService.createDirectMessage(
      req.user.workspaceId,
      req.user.id,
      dto,
    );
  }

  @Put('channels/:channelId')
  async updateChannel(
    @Param('channelId') channelId: string,
    @Body() dto: UpdateChannelDto,
  ) {
    return this.teamChatService.updateChannel(channelId, dto);
  }

  @Post('channels/:channelId/members')
  async addMember(
    @Param('channelId') channelId: string,
    @Body() dto: AddChannelMemberDto,
  ) {
    return this.teamChatService.addMember(channelId, dto);
  }

  @Delete('channels/:channelId/members/:userId')
  async removeMember(
    @Param('channelId') channelId: string,
    @Param('userId') userId: string,
  ) {
    return this.teamChatService.removeMember(channelId, userId);
  }

  // ============================================
  // MESSAGE ENDPOINTS
  // ============================================

  @Get('channels/:channelId/messages')
  async getMessages(
    @Param('channelId') channelId: string,
    @Query() dto: GetMessagesDto,
  ) {
    return this.teamChatService.getMessages(channelId, dto);
  }

  @Post('messages')
  async sendMessage(
    @Req() req: AuthenticatedRequest,
    @Body() dto: SendMessageDto,
  ) {
    return this.teamChatService.sendMessage(req.user.id, dto);
  }

  @Put('messages/:messageId')
  async updateMessage(
    @Req() req: AuthenticatedRequest,
    @Param('messageId') messageId: string,
    @Body() dto: UpdateMessageDto,
  ) {
    return this.teamChatService.updateMessage(messageId, req.user.id, dto);
  }

  @Delete('messages/:messageId')
  async deleteMessage(
    @Req() req: AuthenticatedRequest,
    @Param('messageId') messageId: string,
  ) {
    const deleted = await this.teamChatService.deleteMessage(
      messageId,
      req.user.id,
    );
    return { deleted };
  }

  @Get('messages/search')
  async searchMessages(
    @Req() req: AuthenticatedRequest,
    @Query() dto: SearchMessagesDto,
  ) {
    return this.teamChatService.searchMessages(
      req.user.workspaceId,
      req.user.id,
      dto,
    );
  }

  // ============================================
  // PRESENCE ENDPOINTS
  // ============================================

  @Get('presence/:userId')
  async getPresence(@Param('userId') userId: string) {
    return this.teamChatService.getPresence(userId);
  }

  @Post('presence')
  async updatePresence(
    @Req() req: AuthenticatedRequest,
    @Body() dto: { status: 'online' | 'away' | 'offline' | 'dnd' },
  ) {
    await this.teamChatService.updatePresence(req.user.id, dto.status);
    return { success: true };
  }
}
