/**
 * CHATFORM DTOs
 * =============
 * Data Transfer Objects for chatform API endpoints.
 */

import {
  ChatformType,
  ChatformStatus,
  ChatformQuestion,
  ChatformBranding,
  ChatformAnswer,
} from '../entities/chatform.entity';

// Create chatform
export class CreateChatformDto {
  name: string;
  description?: string;
  type: ChatformType;
  questions: ChatformQuestion[];
  branding?: Partial<ChatformBranding>;
  qualificationThreshold?: number;
  redirectUrl?: string;
  eventTypeId?: string;
  notifyOnSubmission?: boolean;
  notifyEmail?: string;
}

// Update chatform
export class UpdateChatformDto {
  name?: string;
  description?: string;
  type?: ChatformType;
  status?: ChatformStatus;
  questions?: ChatformQuestion[];
  branding?: Partial<ChatformBranding>;
  qualificationThreshold?: number;
  redirectUrl?: string;
  eventTypeId?: string;
  notifyOnSubmission?: boolean;
  notifyEmail?: string;
}

// Submit chatform (public)
export class SubmitChatformDto {
  chatformId: string;
  guestName?: string;
  guestEmail?: string;
  guestPhone?: string;
  guestCompany?: string;
  answers: ChatformAnswer[];
  sourceUrl?: string;
}

// Start chatform session (for AI conversation mode)
export class StartChatformSessionDto {
  chatformId: string;
  guestName?: string;
  guestEmail?: string;
}

// Answer a question in AI mode
export class AnswerQuestionDto {
  submissionId: string;
  questionId: string;
  value: string | number | string[] | boolean;
}

// Get submissions with filters
export class GetSubmissionsDto {
  chatformId?: string;
  status?: string;
  startDate?: string;
  endDate?: string;
  limit?: number;
  offset?: number;
}

// Chatform stats response
export interface ChatformStatsDto {
  activeForms: number;
  totalSubmissions: number;
  qualifiedLeads: number;
  conversionRate: number;
}
