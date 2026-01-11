/**
 * CHATFORM ENTITIES
 * =================
 * TypeScript interfaces for AI-powered lead qualification chatforms.
 */

// Question types for chatform builder
export type QuestionType =
  | 'text'
  | 'email'
  | 'phone'
  | 'number'
  | 'select'
  | 'multi_select'
  | 'boolean'
  | 'rating'
  | 'date'
  | 'url'
  | 'company'
  | 'job_title';

// Chatform types
export type ChatformType = 'website' | 'pre_meeting' | 'standalone';

// Chatform status
export type ChatformStatus = 'active' | 'draft' | 'paused' | 'archived';

// Submission status
export type SubmissionStatus = 'completed' | 'partial' | 'qualified' | 'disqualified';

// Question definition
export interface ChatformQuestion {
  id: string;
  type: QuestionType;
  question: string;
  description?: string;
  required: boolean;
  options?: string[];        // For select/multi_select
  minValue?: number;         // For number/rating
  maxValue?: number;
  placeholder?: string;
  aiFollowUp?: boolean;      // Allow AI to ask follow-up questions
  qualificationRule?: QualificationRule;
}

// Qualification rule for a question
export interface QualificationRule {
  operator: 'equals' | 'not_equals' | 'contains' | 'greater_than' | 'less_than' | 'in' | 'not_in';
  value: string | number | string[];
  action: 'qualify' | 'disqualify' | 'score';
  score?: number;            // Points to add/subtract
}

// Chatform branding
export interface ChatformBranding {
  logo?: string;
  primaryColor: string;
  backgroundColor: string;
  fontFamily?: string;
  welcomeMessage: string;
  completionMessage: string;
}

// Main Chatform entity
export interface Chatform {
  id: string;
  userId: string;
  workspaceId: string;
  name: string;
  slug: string;
  description?: string;
  type: ChatformType;
  status: ChatformStatus;
  questions: ChatformQuestion[];
  branding: ChatformBranding;

  // Settings
  qualificationThreshold?: number;  // Minimum score to qualify
  redirectUrl?: string;             // Redirect after completion
  eventTypeId?: string;             // Link to scheduling event type
  notifyOnSubmission: boolean;
  notifyEmail?: string;

  // Analytics
  totalSubmissions: number;
  qualifiedCount: number;
  conversionRate: number;

  createdAt: Date;
  updatedAt: Date;
}

// Answer to a question
export interface ChatformAnswer {
  questionId: string;
  value: string | number | string[] | boolean;
  score?: number;
}

// Chatform submission
export interface ChatformSubmission {
  id: string;
  chatformId: string;
  workspaceId: string;

  // Guest info
  guestName?: string;
  guestEmail?: string;
  guestPhone?: string;
  guestCompany?: string;

  // Answers
  answers: ChatformAnswer[];
  totalScore: number;
  status: SubmissionStatus;

  // AI conversation
  aiConversation?: AIMessage[];

  // Metadata
  sourceUrl?: string;
  userAgent?: string;
  ipAddress?: string;

  // Integration
  leadId?: string;           // CRM lead ID if synced
  bookingId?: string;        // Scheduling booking ID if booked

  startedAt: Date;
  completedAt?: Date;
  createdAt: Date;
}

// AI conversation message
export interface AIMessage {
  role: 'assistant' | 'user';
  content: string;
  timestamp: Date;
}
