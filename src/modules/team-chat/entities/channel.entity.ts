/**
 * CHANNEL ENTITY
 * ===============
 * Represents a chat channel (public, private, or direct message).
 */

export type ChannelType = 'public' | 'private' | 'direct';

export interface Channel {
  id: string;
  workspaceId: string;
  name: string;
  type: ChannelType;
  description?: string;
  members: string[]; // user IDs
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
  isArchived: boolean;
}

export interface ChannelMember {
  channelId: string;
  userId: string;
  role: 'owner' | 'admin' | 'member';
  joinedAt: Date;
  lastReadAt?: Date;
  notificationPreference: 'all' | 'mentions' | 'none';
}
