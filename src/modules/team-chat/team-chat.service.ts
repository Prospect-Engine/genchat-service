/**
 * TEAM CHAT SERVICE
 * ==================
 * Business logic for team chat functionality.
 */

import { Injectable } from '@nestjs/common';
import { Channel, ChannelMember } from './entities/channel.entity';
import { Message, Reaction, ReadReceipt } from './entities/message.entity';
import {
  CreateChannelDto,
  UpdateChannelDto,
  CreateDirectMessageDto,
  AddChannelMemberDto,
} from './dto/channel.dto';
import {
  SendMessageDto,
  UpdateMessageDto,
  AddReactionDto,
  MarkReadDto,
  GetMessagesDto,
  SearchMessagesDto,
} from './dto/message.dto';

@Injectable()
export class TeamChatService {
  // In-memory storage for demo (replace with database in production)
  private channels: Map<string, Channel> = new Map();
  private messages: Map<string, Message[]> = new Map();
  private reactions: Map<string, Reaction[]> = new Map();
  private readReceipts: Map<string, ReadReceipt> = new Map();

  constructor() {
    // Initialize with some default channels
    this.initializeDefaultChannels();
  }

  private initializeDefaultChannels() {
    const generalChannel: Channel = {
      id: 'ch-general',
      workspaceId: 'default',
      name: 'general',
      type: 'public',
      description: 'General discussions',
      members: [],
      createdBy: 'system',
      createdAt: new Date(),
      updatedAt: new Date(),
      isArchived: false,
    };

    this.channels.set(generalChannel.id, generalChannel);
    this.messages.set(generalChannel.id, []);
  }

  // ============================================
  // CHANNEL OPERATIONS
  // ============================================

  async getChannels(workspaceId: string, userId: string): Promise<Channel[]> {
    return Array.from(this.channels.values()).filter(
      (channel) =>
        channel.workspaceId === workspaceId &&
        (channel.type === 'public' || channel.members.includes(userId)),
    );
  }

  async getDirectMessages(workspaceId: string, userId: string): Promise<Channel[]> {
    return Array.from(this.channels.values()).filter(
      (channel) =>
        channel.workspaceId === workspaceId &&
        channel.type === 'direct' &&
        channel.members.includes(userId),
    );
  }

  async getChannel(channelId: string): Promise<Channel | null> {
    return this.channels.get(channelId) || null;
  }

  async createChannel(
    workspaceId: string,
    userId: string,
    dto: CreateChannelDto,
  ): Promise<Channel> {
    const channel: Channel = {
      id: `ch-${Date.now()}`,
      workspaceId,
      name: dto.name.toLowerCase().replace(/\s+/g, '-'),
      type: dto.type,
      description: dto.description,
      members: [userId, ...(dto.memberIds || [])],
      createdBy: userId,
      createdAt: new Date(),
      updatedAt: new Date(),
      isArchived: false,
    };

    this.channels.set(channel.id, channel);
    this.messages.set(channel.id, []);

    return channel;
  }

  async createDirectMessage(
    workspaceId: string,
    userId: string,
    dto: CreateDirectMessageDto,
  ): Promise<Channel> {
    // Check if DM already exists between these users
    const existingDm = Array.from(this.channels.values()).find(
      (channel) =>
        channel.type === 'direct' &&
        channel.members.includes(userId) &&
        dto.participantIds.every((id) => channel.members.includes(id)),
    );

    if (existingDm) {
      return existingDm;
    }

    const allMembers = [userId, ...dto.participantIds];
    const channel: Channel = {
      id: `dm-${Date.now()}`,
      workspaceId,
      name: allMembers.join('-'), // Will be replaced with user names on client
      type: 'direct',
      members: allMembers,
      createdBy: userId,
      createdAt: new Date(),
      updatedAt: new Date(),
      isArchived: false,
    };

    this.channels.set(channel.id, channel);
    this.messages.set(channel.id, []);

    return channel;
  }

  async updateChannel(
    channelId: string,
    dto: UpdateChannelDto,
  ): Promise<Channel | null> {
    const channel = this.channels.get(channelId);
    if (!channel) return null;

    const updated: Channel = {
      ...channel,
      ...dto,
      updatedAt: new Date(),
    };

    this.channels.set(channelId, updated);
    return updated;
  }

  async addMember(
    channelId: string,
    dto: AddChannelMemberDto,
  ): Promise<Channel | null> {
    const channel = this.channels.get(channelId);
    if (!channel) return null;

    if (!channel.members.includes(dto.userId)) {
      channel.members.push(dto.userId);
      channel.updatedAt = new Date();
      this.channels.set(channelId, channel);
    }

    return channel;
  }

  async removeMember(channelId: string, userId: string): Promise<Channel | null> {
    const channel = this.channels.get(channelId);
    if (!channel) return null;

    channel.members = channel.members.filter((id) => id !== userId);
    channel.updatedAt = new Date();
    this.channels.set(channelId, channel);

    return channel;
  }

  // ============================================
  // MESSAGE OPERATIONS
  // ============================================

  async getMessages(
    channelId: string,
    dto: GetMessagesDto,
  ): Promise<{ messages: Message[]; hasMore: boolean }> {
    const channelMessages = this.messages.get(channelId) || [];
    const limit = dto.limit || 50;

    let filteredMessages = channelMessages;

    // Filter by thread if specified
    if (dto.threadId) {
      filteredMessages = filteredMessages.filter(
        (msg) => msg.threadId === dto.threadId || msg.id === dto.threadId,
      );
    }

    // Apply cursor pagination
    let startIndex = 0;
    if (dto.cursor) {
      const cursorIndex = filteredMessages.findIndex((msg) => msg.id === dto.cursor);
      if (cursorIndex !== -1) {
        startIndex = cursorIndex + 1;
      }
    }

    const paginatedMessages = filteredMessages.slice(startIndex, startIndex + limit);
    const hasMore = startIndex + limit < filteredMessages.length;

    return { messages: paginatedMessages, hasMore };
  }

  async sendMessage(userId: string, dto: SendMessageDto): Promise<Message> {
    const message: Message = {
      id: `msg-${Date.now()}`,
      channelId: dto.channelId,
      senderId: userId,
      content: dto.content,
      type: dto.type || 'text',
      threadId: dto.threadId,
      mentions: dto.mentions,
      isEdited: false,
      isPinned: false,
      createdAt: new Date(),
    };

    const channelMessages = this.messages.get(dto.channelId) || [];
    channelMessages.push(message);
    this.messages.set(dto.channelId, channelMessages);

    // Update channel's updatedAt
    const channel = this.channels.get(dto.channelId);
    if (channel) {
      channel.updatedAt = new Date();
      this.channels.set(dto.channelId, channel);
    }

    return message;
  }

  async updateMessage(
    messageId: string,
    userId: string,
    dto: UpdateMessageDto,
  ): Promise<Message | null> {
    for (const [channelId, messages] of this.messages) {
      const index = messages.findIndex(
        (msg) => msg.id === messageId && msg.senderId === userId,
      );
      if (index !== -1) {
        messages[index] = {
          ...messages[index],
          content: dto.content,
          isEdited: true,
          updatedAt: new Date(),
        };
        return messages[index];
      }
    }
    return null;
  }

  async deleteMessage(messageId: string, userId: string): Promise<boolean> {
    for (const [channelId, messages] of this.messages) {
      const index = messages.findIndex(
        (msg) => msg.id === messageId && msg.senderId === userId,
      );
      if (index !== -1) {
        messages[index].deletedAt = new Date();
        return true;
      }
    }
    return false;
  }

  async addReaction(userId: string, dto: AddReactionDto): Promise<Reaction> {
    const reaction: Reaction = {
      messageId: dto.messageId,
      emoji: dto.emoji,
      userId,
      createdAt: new Date(),
    };

    const messageReactions = this.reactions.get(dto.messageId) || [];

    // Toggle reaction - remove if exists, add if not
    const existingIndex = messageReactions.findIndex(
      (r) => r.userId === userId && r.emoji === dto.emoji,
    );

    if (existingIndex !== -1) {
      messageReactions.splice(existingIndex, 1);
    } else {
      messageReactions.push(reaction);
    }

    this.reactions.set(dto.messageId, messageReactions);
    return reaction;
  }

  async getReactions(messageId: string): Promise<Reaction[]> {
    return this.reactions.get(messageId) || [];
  }

  async markAsRead(userId: string, dto: MarkReadDto): Promise<void> {
    const key = `${dto.channelId}-${userId}`;
    this.readReceipts.set(key, {
      channelId: dto.channelId,
      userId,
      lastReadMessageId: dto.messageId,
      lastReadAt: new Date(),
    });
  }

  async searchMessages(
    workspaceId: string,
    userId: string,
    dto: SearchMessagesDto,
  ): Promise<Message[]> {
    const results: Message[] = [];
    const query = dto.query.toLowerCase();

    for (const [channelId, messages] of this.messages) {
      const channel = this.channels.get(channelId);

      // Only search channels the user has access to
      if (
        channel &&
        (channel.type === 'public' || channel.members.includes(userId))
      ) {
        // Filter by specific channel if provided
        if (dto.channelId && channelId !== dto.channelId) continue;

        const matchingMessages = messages.filter(
          (msg) =>
            msg.content.toLowerCase().includes(query) && !msg.deletedAt,
        );
        results.push(...matchingMessages);
      }
    }

    // Sort by date descending and limit
    return results
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, dto.limit || 20);
  }

  // ============================================
  // PRESENCE & TYPING
  // ============================================

  private userPresence: Map<string, { status: string; lastSeen: Date }> = new Map();
  private typingUsers: Map<string, Set<string>> = new Map(); // channelId -> Set of userIds

  async updatePresence(
    userId: string,
    status: 'online' | 'away' | 'offline' | 'dnd',
  ): Promise<void> {
    this.userPresence.set(userId, { status, lastSeen: new Date() });
  }

  async getPresence(userId: string): Promise<{ status: string; lastSeen: Date } | null> {
    return this.userPresence.get(userId) || null;
  }

  async setTyping(channelId: string, userId: string, isTyping: boolean): Promise<void> {
    if (!this.typingUsers.has(channelId)) {
      this.typingUsers.set(channelId, new Set());
    }

    const channelTyping = this.typingUsers.get(channelId)!;

    if (isTyping) {
      channelTyping.add(userId);
    } else {
      channelTyping.delete(userId);
    }
  }

  async getTypingUsers(channelId: string): Promise<string[]> {
    return Array.from(this.typingUsers.get(channelId) || []);
  }
}
