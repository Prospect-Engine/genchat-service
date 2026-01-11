/**
 * SCHEDULING CONTROLLER
 * ======================
 * REST API endpoints for Calendly-style scheduling.
 */

import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  Req,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { SchedulingService } from './scheduling.service';
import {
  CreateEventTypeDto,
  UpdateEventTypeDto,
  UpdateAvailabilityDto,
  DateOverrideDto,
  CreateBookingDto,
  RescheduleBookingDto,
  CancelBookingDto,
  GetAvailableSlotsDto,
  GetBookingsDto,
} from './dto/scheduling.dto';

@Controller('scheduling')
export class SchedulingController {
  constructor(private readonly schedulingService: SchedulingService) {}

  // ============================================
  // EVENT TYPE ENDPOINTS
  // ============================================

  @Post('event-types')
  async createEventType(@Req() req: any, @Body() dto: CreateEventTypeDto) {
    const { userId, workspaceId } = this.extractUserContext(req);
    return this.schedulingService.createEventType(userId, workspaceId, dto);
  }

  @Get('event-types')
  async getEventTypes(@Req() req: any) {
    const { userId, workspaceId } = this.extractUserContext(req);
    return this.schedulingService.getEventTypes(userId, workspaceId);
  }

  @Get('event-types/:id')
  async getEventType(@Param('id') id: string) {
    return this.schedulingService.getEventType(id);
  }

  @Put('event-types/:id')
  async updateEventType(@Param('id') id: string, @Body() dto: UpdateEventTypeDto) {
    return this.schedulingService.updateEventType(id, dto);
  }

  @Delete('event-types/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteEventType(@Param('id') id: string) {
    await this.schedulingService.deleteEventType(id);
  }

  // Public endpoint for booking pages
  @Get('public/:userId/event-types/:slug')
  async getPublicEventType(
    @Param('userId') userId: string,
    @Param('slug') slug: string,
  ) {
    return this.schedulingService.getEventTypeBySlug(slug, userId);
  }

  // ============================================
  // AVAILABILITY ENDPOINTS
  // ============================================

  @Get('availability')
  async getAvailability(@Req() req: any) {
    const { userId, workspaceId } = this.extractUserContext(req);
    return this.schedulingService.getOrCreateAvailability(userId, workspaceId);
  }

  @Put('availability')
  async updateAvailability(@Req() req: any, @Body() dto: UpdateAvailabilityDto) {
    const { userId, workspaceId } = this.extractUserContext(req);
    return this.schedulingService.updateAvailability(userId, workspaceId, dto);
  }

  @Post('availability/date-overrides')
  async addDateOverride(@Req() req: any, @Body() dto: DateOverrideDto) {
    const { userId, workspaceId } = this.extractUserContext(req);
    return this.schedulingService.addDateOverride(userId, workspaceId, dto);
  }

  @Delete('availability/date-overrides/:date')
  @HttpCode(HttpStatus.NO_CONTENT)
  async removeDateOverride(@Req() req: any, @Param('date') date: string) {
    const { userId, workspaceId } = this.extractUserContext(req);
    await this.schedulingService.removeDateOverride(userId, workspaceId, date);
  }

  // ============================================
  // AVAILABLE SLOTS ENDPOINTS
  // ============================================

  @Get('slots')
  async getAvailableSlots(@Query() dto: GetAvailableSlotsDto) {
    return this.schedulingService.getAvailableSlots(dto);
  }

  // Public endpoint for booking pages
  @Get('public/slots')
  async getPublicAvailableSlots(@Query() dto: GetAvailableSlotsDto) {
    return this.schedulingService.getAvailableSlots(dto);
  }

  // ============================================
  // BOOKING ENDPOINTS
  // ============================================

  @Post('bookings')
  async createBooking(@Body() dto: CreateBookingDto) {
    return this.schedulingService.createBooking(dto);
  }

  // Public endpoint for guest bookings
  @Post('public/bookings')
  async createPublicBooking(@Body() dto: CreateBookingDto) {
    return this.schedulingService.createBooking(dto);
  }

  @Get('bookings')
  async getBookings(@Req() req: any, @Query() dto: GetBookingsDto) {
    const { userId, workspaceId } = this.extractUserContext(req);
    return this.schedulingService.getBookings(userId, workspaceId, dto);
  }

  @Get('bookings/:id')
  async getBooking(@Param('id') id: string) {
    return this.schedulingService.getBooking(id);
  }

  @Post('bookings/:id/reschedule')
  async rescheduleBooking(
    @Param('id') id: string,
    @Body() dto: RescheduleBookingDto,
  ) {
    return this.schedulingService.rescheduleBooking(id, dto);
  }

  @Post('bookings/:id/cancel')
  async cancelBooking(@Param('id') id: string, @Body() dto: CancelBookingDto) {
    return this.schedulingService.cancelBooking(id, dto.reason);
  }

  @Patch('bookings/:id/complete')
  async markBookingCompleted(@Param('id') id: string) {
    return this.schedulingService.markBookingCompleted(id);
  }

  @Patch('bookings/:id/no-show')
  async markBookingNoShow(@Param('id') id: string) {
    return this.schedulingService.markBookingNoShow(id);
  }

  // ============================================
  // HELPER METHODS
  // ============================================

  private extractUserContext(req: any): { userId: string; workspaceId: string } {
    // Extract from JWT token or headers (set by auth middleware)
    const userId = req.user?.id || req.headers['x-user-id'] || 'default-user';
    const workspaceId = req.headers['x-workspace-id'] || 'default-workspace';
    return { userId, workspaceId };
  }
}
