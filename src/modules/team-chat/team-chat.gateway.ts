/**
 * TEAM CHAT GATEWAY
 * ==================
 * WebSocket gateway for real-time chat functionality.
 */

import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { TeamChatService } from './team-chat.service';
import { SendMessageDto, AddReactionDto, MarkReadDto } from './dto/message.dto';

interface AuthenticatedSocket extends Socket {
  userId?: string;
  workspaceId?: string;
}

@WebSocketGateway({
  namespace: '/team-chat',
  cors: {
    origin: '*',
    credentials: true,
  },
})
export class TeamChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private userSockets: Map<string, Set<string>> = new Map(); // userId -> Set of socket IDs

  constructor(private readonly teamChatService: TeamChatService) {}

  async handleConnection(client: AuthenticatedSocket) {
    // Extract user info from handshake (should be set by auth middleware)
    const userId = client.handshake.auth?.userId || client.handshake.query?.userId as string;
    const workspaceId = client.handshake.auth?.workspaceId || client.handshake.query?.workspaceId as string;

    if (!userId) {
      client.disconnect();
      return;
    }

    client.userId = userId;
    client.workspaceId = workspaceId;

    // Track user's socket connections
    if (!this.userSockets.has(userId)) {
      this.userSockets.set(userId, new Set());
    }
    this.userSockets.get(userId)!.add(client.id);

    // Update presence to online
    await this.teamChatService.updatePresence(userId, 'online');

    // Broadcast presence update
    this.server.emit('presence:update', { userId, status: 'online' });

    console.log(`User ${userId} connected to team chat`);
  }

  async handleDisconnect(client: AuthenticatedSocket) {
    const userId = client.userId;
    if (!userId) return;

    // Remove this socket from user's connections
    const userSocketIds = this.userSockets.get(userId);
    if (userSocketIds) {
      userSocketIds.delete(client.id);

      // If no more sockets, user is offline
      if (userSocketIds.size === 0) {
        this.userSockets.delete(userId);
        await this.teamChatService.updatePresence(userId, 'offline');
        this.server.emit('presence:update', { userId, status: 'offline' });
      }
    }

    console.log(`User ${userId} disconnected from team chat`);
  }

  // ============================================
  // CHANNEL EVENTS
  // ============================================

  @SubscribeMessage('channel:join')
  async handleJoinChannel(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { channelId: string },
  ) {
    client.join(`channel:${data.channelId}`);
    return { success: true };
  }

  @SubscribeMessage('channel:leave')
  async handleLeaveChannel(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { channelId: string },
  ) {
    client.leave(`channel:${data.channelId}`);
    return { success: true };
  }

  // ============================================
  // MESSAGE EVENTS
  // ============================================

  @SubscribeMessage('message:send')
  async handleSendMessage(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() dto: SendMessageDto,
  ) {
    const userId = client.userId;
    if (!userId) return { error: 'Not authenticated' };

    try {
      const message = await this.teamChatService.sendMessage(userId, dto);

      // Broadcast to all users in the channel
      this.server.to(`channel:${dto.channelId}`).emit('message:new', message);

      return { success: true, message };
    } catch (error) {
      return { error: 'Failed to send message' };
    }
  }

  @SubscribeMessage('message:edit')
  async handleEditMessage(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { messageId: string; content: string },
  ) {
    const userId = client.userId;
    if (!userId) return { error: 'Not authenticated' };

    try {
      const message = await this.teamChatService.updateMessage(
        data.messageId,
        userId,
        { content: data.content },
      );

      if (message) {
        this.server.to(`channel:${message.channelId}`).emit('message:updated', message);
        return { success: true, message };
      }

      return { error: 'Message not found' };
    } catch (error) {
      return { error: 'Failed to edit message' };
    }
  }

  @SubscribeMessage('message:delete')
  async handleDeleteMessage(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { messageId: string; channelId: string },
  ) {
    const userId = client.userId;
    if (!userId) return { error: 'Not authenticated' };

    try {
      const deleted = await this.teamChatService.deleteMessage(data.messageId, userId);

      if (deleted) {
        this.server.to(`channel:${data.channelId}`).emit('message:deleted', {
          messageId: data.messageId,
          channelId: data.channelId,
        });
        return { success: true };
      }

      return { error: 'Message not found' };
    } catch (error) {
      return { error: 'Failed to delete message' };
    }
  }

  // ============================================
  // REACTION EVENTS
  // ============================================

  @SubscribeMessage('reaction:add')
  async handleAddReaction(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() dto: AddReactionDto & { channelId: string },
  ) {
    const userId = client.userId;
    if (!userId) return { error: 'Not authenticated' };

    try {
      const reaction = await this.teamChatService.addReaction(userId, dto);

      this.server.to(`channel:${dto.channelId}`).emit('reaction:updated', {
        messageId: dto.messageId,
        reactions: await this.teamChatService.getReactions(dto.messageId),
      });

      return { success: true, reaction };
    } catch (error) {
      return { error: 'Failed to add reaction' };
    }
  }

  // ============================================
  // READ RECEIPTS
  // ============================================

  @SubscribeMessage('message:read')
  async handleMarkRead(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() dto: MarkReadDto,
  ) {
    const userId = client.userId;
    if (!userId) return { error: 'Not authenticated' };

    await this.teamChatService.markAsRead(userId, dto);

    // Notify others in channel
    this.server.to(`channel:${dto.channelId}`).emit('read:update', {
      channelId: dto.channelId,
      userId,
      messageId: dto.messageId,
    });

    return { success: true };
  }

  // ============================================
  // TYPING INDICATORS
  // ============================================

  @SubscribeMessage('typing:start')
  async handleTypingStart(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { channelId: string },
  ) {
    const userId = client.userId;
    if (!userId) return;

    await this.teamChatService.setTyping(data.channelId, userId, true);

    client.to(`channel:${data.channelId}`).emit('typing:update', {
      channelId: data.channelId,
      userId,
      isTyping: true,
    });
  }

  @SubscribeMessage('typing:stop')
  async handleTypingStop(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { channelId: string },
  ) {
    const userId = client.userId;
    if (!userId) return;

    await this.teamChatService.setTyping(data.channelId, userId, false);

    client.to(`channel:${data.channelId}`).emit('typing:update', {
      channelId: data.channelId,
      userId,
      isTyping: false,
    });
  }

  // ============================================
  // PRESENCE
  // ============================================

  @SubscribeMessage('presence:update')
  async handlePresenceUpdate(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { status: 'online' | 'away' | 'dnd' },
  ) {
    const userId = client.userId;
    if (!userId) return;

    await this.teamChatService.updatePresence(userId, data.status);
    this.server.emit('presence:update', { userId, status: data.status });
  }
}
