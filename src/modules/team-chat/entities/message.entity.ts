/**
 * MESSAGE ENTITY
 * ===============
 * Represents a chat message.
 */

export type MessageType = 'text' | 'file' | 'image' | 'system';

export interface Message {
  id: string;
  channelId: string;
  senderId: string;
  content: string;
  type: MessageType;
  attachments?: Attachment[];
  threadId?: string; // Parent message ID if this is a reply
  mentions?: string[]; // user IDs
  isEdited: boolean;
  isPinned: boolean;
  createdAt: Date;
  updatedAt?: Date;
  deletedAt?: Date;
}

export interface Attachment {
  id: string;
  messageId: string;
  name: string;
  url: string;
  type: string;
  size: number;
  thumbnailUrl?: string;
}

export interface Reaction {
  messageId: string;
  emoji: string;
  userId: string;
  createdAt: Date;
}

export interface ReadReceipt {
  channelId: string;
  userId: string;
  lastReadMessageId: string;
  lastReadAt: Date;
}
