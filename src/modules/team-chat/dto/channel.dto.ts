/**
 * CHANNEL DTOs
 * =============
 * Data transfer objects for channel operations.
 */

import { IsString, IsOptional, IsEnum, IsArray, IsBoolean } from 'class-validator';

export class CreateChannelDto {
  @IsString()
  name: string;

  @IsEnum(['public', 'private'])
  type: 'public' | 'private';

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  memberIds?: string[];
}

export class UpdateChannelDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsBoolean()
  isArchived?: boolean;
}

export class CreateDirectMessageDto {
  @IsArray()
  @IsString({ each: true })
  participantIds: string[];
}

export class AddChannelMemberDto {
  @IsString()
  userId: string;

  @IsOptional()
  @IsEnum(['admin', 'member'])
  role?: 'admin' | 'member';
}
