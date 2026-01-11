/**
 * CHATFORM SERVICE
 * =================
 * Business logic for AI-powered lead qualification chatforms.
 */

import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import {
  Chatform,
  ChatformSubmission,
  ChatformBranding,
  ChatformQuestion,
  QualificationRule,
  SubmissionStatus,
} from './entities/chatform.entity';
import {
  CreateChatformDto,
  UpdateChatformDto,
  SubmitChatformDto,
  GetSubmissionsDto,
  ChatformStatsDto,
} from './dto/chatform.dto';

@Injectable()
export class ChatformService {
  // In-memory storage (replace with database in production)
  private chatforms: Map<string, Chatform> = new Map();
  private submissions: Map<string, ChatformSubmission> = new Map();

  // ============================================
  // CHATFORM CRUD METHODS
  // ============================================

  async createChatform(
    userId: string,
    workspaceId: string,
    dto: CreateChatformDto,
  ): Promise<Chatform> {
    const slug = this.generateSlug(dto.name);

    const defaultBranding: ChatformBranding = {
      primaryColor: '#10b981',
      backgroundColor: '#ffffff',
      welcomeMessage: 'Hi! Let\'s get to know you better.',
      completionMessage: 'Thank you for your time! We\'ll be in touch soon.',
      ...dto.branding,
    };

    const chatform: Chatform = {
      id: uuidv4(),
      userId,
      workspaceId,
      name: dto.name,
      slug,
      description: dto.description,
      type: dto.type,
      status: 'draft',
      questions: dto.questions || [],
      branding: defaultBranding,
      qualificationThreshold: dto.qualificationThreshold,
      redirectUrl: dto.redirectUrl,
      eventTypeId: dto.eventTypeId,
      notifyOnSubmission: dto.notifyOnSubmission ?? true,
      notifyEmail: dto.notifyEmail,
      totalSubmissions: 0,
      qualifiedCount: 0,
      conversionRate: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    this.chatforms.set(chatform.id, chatform);
    return chatform;
  }

  async getChatforms(userId: string, workspaceId: string): Promise<Chatform[]> {
    return Array.from(this.chatforms.values()).filter(
      (cf) => cf.userId === userId && cf.workspaceId === workspaceId,
    );
  }

  async getChatform(id: string): Promise<Chatform> {
    const chatform = this.chatforms.get(id);
    if (!chatform) {
      throw new NotFoundException('Chatform not found');
    }
    return chatform;
  }

  async getChatformBySlug(slug: string, workspaceId: string): Promise<Chatform> {
    const chatform = Array.from(this.chatforms.values()).find(
      (cf) => cf.slug === slug && cf.workspaceId === workspaceId && cf.status === 'active',
    );
    if (!chatform) {
      throw new NotFoundException('Chatform not found');
    }
    return chatform;
  }

  async updateChatform(id: string, dto: UpdateChatformDto): Promise<Chatform> {
    const chatform = await this.getChatform(id);

    Object.assign(chatform, {
      ...dto,
      slug: dto.name ? this.generateSlug(dto.name) : chatform.slug,
      branding: dto.branding ? { ...chatform.branding, ...dto.branding } : chatform.branding,
      updatedAt: new Date(),
    });

    this.chatforms.set(id, chatform);
    return chatform;
  }

  async deleteChatform(id: string): Promise<void> {
    if (!this.chatforms.has(id)) {
      throw new NotFoundException('Chatform not found');
    }
    this.chatforms.delete(id);
  }

  async duplicateChatform(id: string, userId: string, workspaceId: string): Promise<Chatform> {
    const original = await this.getChatform(id);

    const duplicate: Chatform = {
      ...original,
      id: uuidv4(),
      userId,
      workspaceId,
      name: `${original.name} (Copy)`,
      slug: this.generateSlug(`${original.name} copy`),
      status: 'draft',
      totalSubmissions: 0,
      qualifiedCount: 0,
      conversionRate: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    this.chatforms.set(duplicate.id, duplicate);
    return duplicate;
  }

  // ============================================
  // SUBMISSION METHODS
  // ============================================

  async submitChatform(dto: SubmitChatformDto): Promise<ChatformSubmission> {
    const chatform = await this.getChatform(dto.chatformId);

    if (chatform.status !== 'active') {
      throw new BadRequestException('This chatform is not active');
    }

    // Calculate score
    let totalScore = 0;
    const scoredAnswers = dto.answers.map((answer) => {
      const question = chatform.questions.find((q) => q.id === answer.questionId);
      let score = 0;

      if (question?.qualificationRule) {
        score = this.evaluateRule(question.qualificationRule, answer.value);
      }

      totalScore += score;
      return { ...answer, score };
    });

    // Determine status
    let status: SubmissionStatus = 'completed';
    if (chatform.qualificationThreshold !== undefined) {
      status = totalScore >= chatform.qualificationThreshold ? 'qualified' : 'disqualified';
    }

    const submission: ChatformSubmission = {
      id: uuidv4(),
      chatformId: dto.chatformId,
      workspaceId: chatform.workspaceId,
      guestName: dto.guestName,
      guestEmail: dto.guestEmail,
      guestPhone: dto.guestPhone,
      guestCompany: dto.guestCompany,
      answers: scoredAnswers,
      totalScore,
      status,
      sourceUrl: dto.sourceUrl,
      startedAt: new Date(),
      completedAt: new Date(),
      createdAt: new Date(),
    };

    this.submissions.set(submission.id, submission);

    // Update chatform stats
    chatform.totalSubmissions += 1;
    if (status === 'qualified') {
      chatform.qualifiedCount += 1;
    }
    chatform.conversionRate = chatform.totalSubmissions > 0
      ? (chatform.qualifiedCount / chatform.totalSubmissions) * 100
      : 0;
    this.chatforms.set(chatform.id, chatform);

    return submission;
  }

  async getSubmissions(
    userId: string,
    workspaceId: string,
    dto?: GetSubmissionsDto,
  ): Promise<ChatformSubmission[]> {
    let submissions = Array.from(this.submissions.values()).filter(
      (s) => s.workspaceId === workspaceId,
    );

    if (dto?.chatformId) {
      submissions = submissions.filter((s) => s.chatformId === dto.chatformId);
    }

    if (dto?.status) {
      submissions = submissions.filter((s) => s.status === dto.status);
    }

    if (dto?.startDate) {
      const start = new Date(dto.startDate);
      submissions = submissions.filter((s) => new Date(s.createdAt) >= start);
    }

    if (dto?.endDate) {
      const end = new Date(dto.endDate);
      submissions = submissions.filter((s) => new Date(s.createdAt) <= end);
    }

    // Sort by creation date (newest first)
    submissions.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    // Apply pagination
    const offset = dto?.offset || 0;
    const limit = dto?.limit || 50;
    return submissions.slice(offset, offset + limit);
  }

  async getSubmission(id: string): Promise<ChatformSubmission> {
    const submission = this.submissions.get(id);
    if (!submission) {
      throw new NotFoundException('Submission not found');
    }
    return submission;
  }

  // ============================================
  // STATS METHODS
  // ============================================

  async getStats(userId: string, workspaceId: string): Promise<ChatformStatsDto> {
    const chatforms = await this.getChatforms(userId, workspaceId);
    const submissions = Array.from(this.submissions.values()).filter(
      (s) => s.workspaceId === workspaceId,
    );

    const activeForms = chatforms.filter((cf) => cf.status === 'active').length;
    const totalSubmissions = submissions.length;
    const qualifiedLeads = submissions.filter((s) => s.status === 'qualified').length;
    const conversionRate = totalSubmissions > 0
      ? Math.round((qualifiedLeads / totalSubmissions) * 100)
      : 0;

    return {
      activeForms,
      totalSubmissions,
      qualifiedLeads,
      conversionRate,
    };
  }

  // ============================================
  // HELPER METHODS
  // ============================================

  private generateSlug(name: string): string {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
  }

  private evaluateRule(
    rule: QualificationRule,
    value: string | number | string[] | boolean,
  ): number {
    const { operator, value: ruleValue, action, score = 0 } = rule;

    let matches = false;

    switch (operator) {
      case 'equals':
        matches = value === ruleValue;
        break;
      case 'not_equals':
        matches = value !== ruleValue;
        break;
      case 'contains':
        matches = String(value).toLowerCase().includes(String(ruleValue).toLowerCase());
        break;
      case 'greater_than':
        matches = Number(value) > Number(ruleValue);
        break;
      case 'less_than':
        matches = Number(value) < Number(ruleValue);
        break;
      case 'in':
        matches = Array.isArray(ruleValue) && ruleValue.includes(String(value));
        break;
      case 'not_in':
        matches = Array.isArray(ruleValue) && !ruleValue.includes(String(value));
        break;
    }

    if (matches) {
      switch (action) {
        case 'qualify':
          return 100; // High score to ensure qualification
        case 'disqualify':
          return -100; // Negative score to ensure disqualification
        case 'score':
          return score;
      }
    }

    return 0;
  }
}
