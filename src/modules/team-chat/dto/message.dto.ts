/**
 * MESSAGE DTOs
 * =============
 * Data transfer objects for message operations.
 */

import { IsString, IsOptional, IsEnum, IsArray } from 'class-validator';

export class SendMessageDto {
  @IsString()
  channelId: string;

  @IsString()
  content: string;

  @IsOptional()
  @IsEnum(['text', 'file', 'image'])
  type?: 'text' | 'file' | 'image';

  @IsOptional()
  @IsString()
  threadId?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  mentions?: string[];
}

export class UpdateMessageDto {
  @IsString()
  content: string;
}

export class AddReactionDto {
  @IsString()
  messageId: string;

  @IsString()
  emoji: string;
}

export class MarkReadDto {
  @IsString()
  channelId: string;

  @IsString()
  messageId: string;
}

export class GetMessagesDto {
  @IsOptional()
  @IsString()
  cursor?: string;

  @IsOptional()
  limit?: number;

  @IsOptional()
  @IsString()
  threadId?: string;
}

export class SearchMessagesDto {
  @IsString()
  query: string;

  @IsOptional()
  @IsString()
  channelId?: string;

  @IsOptional()
  limit?: number;
}
