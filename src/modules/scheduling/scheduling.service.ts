/**
 * SCHEDULING SERVICE
 * ===================
 * Business logic for Calendly-style scheduling.
 */

import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import {
  EventType,
  Availability,
  Booking,
  AvailableSlot,
  TimeSlot,
  WeeklyHours,
} from './entities/scheduling.entity';
import {
  CreateEventTypeDto,
  UpdateEventTypeDto,
  UpdateAvailabilityDto,
  DateOverrideDto,
  CreateBookingDto,
  RescheduleBookingDto,
  GetAvailableSlotsDto,
  GetBookingsDto,
} from './dto/scheduling.dto';

@Injectable()
export class SchedulingService {
  // In-memory storage (replace with database in production)
  private eventTypes: Map<string, EventType> = new Map();
  private availabilities: Map<string, Availability> = new Map();
  private bookings: Map<string, Booking> = new Map();

  // ============================================
  // EVENT TYPE METHODS
  // ============================================

  async createEventType(
    userId: string,
    workspaceId: string,
    dto: CreateEventTypeDto,
  ): Promise<EventType> {
    const slug = this.generateSlug(dto.name);

    const eventType: EventType = {
      id: uuidv4(),
      userId,
      workspaceId,
      name: dto.name,
      slug,
      description: dto.description,
      duration: dto.duration,
      color: dto.color || '#00BCD4',
      location: dto.location,
      locationValue: dto.locationValue,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    this.eventTypes.set(eventType.id, eventType);
    return eventType;
  }

  async getEventTypes(userId: string, workspaceId: string): Promise<EventType[]> {
    return Array.from(this.eventTypes.values()).filter(
      (et) => et.userId === userId && et.workspaceId === workspaceId,
    );
  }

  async getEventType(id: string): Promise<EventType> {
    const eventType = this.eventTypes.get(id);
    if (!eventType) {
      throw new NotFoundException('Event type not found');
    }
    return eventType;
  }

  async getEventTypeBySlug(slug: string, userId: string): Promise<EventType> {
    const eventType = Array.from(this.eventTypes.values()).find(
      (et) => et.slug === slug && et.userId === userId && et.isActive,
    );
    if (!eventType) {
      throw new NotFoundException('Event type not found');
    }
    return eventType;
  }

  async updateEventType(id: string, dto: UpdateEventTypeDto): Promise<EventType> {
    const eventType = await this.getEventType(id);

    Object.assign(eventType, {
      ...dto,
      slug: dto.name ? this.generateSlug(dto.name) : eventType.slug,
      updatedAt: new Date(),
    });

    this.eventTypes.set(id, eventType);
    return eventType;
  }

  async deleteEventType(id: string): Promise<void> {
    if (!this.eventTypes.has(id)) {
      throw new NotFoundException('Event type not found');
    }
    this.eventTypes.delete(id);
  }

  // ============================================
  // AVAILABILITY METHODS
  // ============================================

  async getOrCreateAvailability(userId: string, workspaceId: string): Promise<Availability> {
    const existing = Array.from(this.availabilities.values()).find(
      (a) => a.userId === userId && a.workspaceId === workspaceId,
    );

    if (existing) return existing;

    // Create default availability (Mon-Fri 9-5)
    const defaultHours: TimeSlot[] = [{ start: '09:00', end: '17:00' }];
    const availability: Availability = {
      id: uuidv4(),
      userId,
      workspaceId,
      timezone: 'America/New_York',
      weeklyHours: {
        monday: defaultHours,
        tuesday: defaultHours,
        wednesday: defaultHours,
        thursday: defaultHours,
        friday: defaultHours,
        saturday: [],
        sunday: [],
      },
      bufferBefore: 0,
      bufferAfter: 0,
      minimumNotice: 24, // 24 hours minimum notice
      dateOverrides: [],
    };

    this.availabilities.set(availability.id, availability);
    return availability;
  }

  async updateAvailability(
    userId: string,
    workspaceId: string,
    dto: UpdateAvailabilityDto,
  ): Promise<Availability> {
    const availability = await this.getOrCreateAvailability(userId, workspaceId);

    Object.assign(availability, {
      ...dto,
      weeklyHours: dto.weeklyHours || availability.weeklyHours,
    });

    this.availabilities.set(availability.id, availability);
    return availability;
  }

  async addDateOverride(
    userId: string,
    workspaceId: string,
    dto: DateOverrideDto,
  ): Promise<Availability> {
    const availability = await this.getOrCreateAvailability(userId, workspaceId);

    // Remove existing override for the same date
    availability.dateOverrides = availability.dateOverrides.filter(
      (o) => o.date !== dto.date,
    );

    availability.dateOverrides.push({
      date: dto.date,
      available: dto.available,
      slots: dto.slots,
    });

    this.availabilities.set(availability.id, availability);
    return availability;
  }

  async removeDateOverride(
    userId: string,
    workspaceId: string,
    date: string,
  ): Promise<Availability> {
    const availability = await this.getOrCreateAvailability(userId, workspaceId);

    availability.dateOverrides = availability.dateOverrides.filter(
      (o) => o.date !== date,
    );

    this.availabilities.set(availability.id, availability);
    return availability;
  }

  // ============================================
  // AVAILABLE SLOTS CALCULATION
  // ============================================

  async getAvailableSlots(dto: GetAvailableSlotsDto): Promise<AvailableSlot[]> {
    const eventType = await this.getEventType(dto.eventTypeId);
    const availability = await this.getOrCreateAvailability(
      eventType.userId,
      eventType.workspaceId,
    );

    const startDate = new Date(dto.startDate);
    const endDate = new Date(dto.endDate);
    const timezone = dto.timezone || availability.timezone;

    const slots: AvailableSlot[] = [];
    const currentDate = new Date(startDate);

    while (currentDate <= endDate) {
      const daySlots = await this.getSlotsForDay(
        currentDate,
        eventType,
        availability,
        timezone,
      );
      slots.push(...daySlots);
      currentDate.setDate(currentDate.getDate() + 1);
    }

    return slots;
  }

  private async getSlotsForDay(
    date: Date,
    eventType: EventType,
    availability: Availability,
    timezone: string,
  ): Promise<AvailableSlot[]> {
    const dateString = date.toISOString().split('T')[0];
    const dayOfWeek = this.getDayOfWeek(date);

    // Check for date override
    const override = availability.dateOverrides.find((o) => o.date === dateString);

    let workingHours: TimeSlot[];
    if (override) {
      if (!override.available) return [];
      workingHours = override.slots || [];
    } else {
      workingHours = availability.weeklyHours[dayOfWeek] || [];
    }

    if (workingHours.length === 0) return [];

    const slots: AvailableSlot[] = [];
    const existingBookings = await this.getBookingsForDate(
      eventType.userId,
      eventType.workspaceId,
      dateString,
    );

    for (const hours of workingHours) {
      const daySlots = this.generateTimeSlots(
        date,
        hours.start,
        hours.end,
        eventType.duration,
        availability.bufferBefore,
        availability.bufferAfter,
        availability.minimumNotice,
        existingBookings,
      );
      slots.push(...daySlots);
    }

    return slots;
  }

  private generateTimeSlots(
    date: Date,
    startTime: string,
    endTime: string,
    duration: number,
    bufferBefore: number,
    bufferAfter: number,
    minimumNotice: number,
    existingBookings: Booking[],
  ): AvailableSlot[] {
    const slots: AvailableSlot[] = [];
    const [startHour, startMin] = startTime.split(':').map(Number);
    const [endHour, endMin] = endTime.split(':').map(Number);

    const slotStart = new Date(date);
    slotStart.setHours(startHour, startMin, 0, 0);

    const dayEnd = new Date(date);
    dayEnd.setHours(endHour, endMin, 0, 0);

    const now = new Date();
    const minimumNoticeTime = new Date(now.getTime() + minimumNotice * 60 * 60 * 1000);

    const totalSlotDuration = bufferBefore + duration + bufferAfter;

    while (slotStart.getTime() + duration * 60000 <= dayEnd.getTime()) {
      const slotEnd = new Date(slotStart.getTime() + duration * 60000);

      // Check minimum notice
      const isAfterMinimumNotice = slotStart >= minimumNoticeTime;

      // Check for conflicts with existing bookings
      const hasConflict = existingBookings.some((booking) => {
        if (booking.status === 'cancelled') return false;
        const bookingStart = new Date(booking.startTime);
        const bookingEnd = new Date(booking.endTime);
        const bufferedStart = new Date(bookingStart.getTime() - bufferBefore * 60000);
        const bufferedEnd = new Date(bookingEnd.getTime() + bufferAfter * 60000);
        return slotStart < bufferedEnd && slotEnd > bufferedStart;
      });

      slots.push({
        start: new Date(slotStart),
        end: new Date(slotEnd),
        available: isAfterMinimumNotice && !hasConflict,
      });

      // Move to next slot
      slotStart.setMinutes(slotStart.getMinutes() + duration);
    }

    return slots;
  }

  private getDayOfWeek(date: Date): keyof WeeklyHours {
    const days: (keyof WeeklyHours)[] = [
      'sunday',
      'monday',
      'tuesday',
      'wednesday',
      'thursday',
      'friday',
      'saturday',
    ];
    return days[date.getDay()];
  }

  private async getBookingsForDate(
    userId: string,
    workspaceId: string,
    dateString: string,
  ): Promise<Booking[]> {
    const startOfDay = new Date(dateString);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(dateString);
    endOfDay.setHours(23, 59, 59, 999);

    return Array.from(this.bookings.values()).filter(
      (b) =>
        b.hostUserId === userId &&
        b.workspaceId === workspaceId &&
        new Date(b.startTime) >= startOfDay &&
        new Date(b.startTime) <= endOfDay,
    );
  }

  // ============================================
  // BOOKING METHODS
  // ============================================

  async createBooking(dto: CreateBookingDto): Promise<Booking> {
    const eventType = await this.getEventType(dto.eventTypeId);
    const availability = await this.getOrCreateAvailability(
      eventType.userId,
      eventType.workspaceId,
    );

    const startTime = new Date(dto.startTime);
    const endTime = new Date(startTime.getTime() + eventType.duration * 60000);

    // Validate slot is available
    const dateString = startTime.toISOString().split('T')[0];
    const existingBookings = await this.getBookingsForDate(
      eventType.userId,
      eventType.workspaceId,
      dateString,
    );

    const hasConflict = existingBookings.some((booking) => {
      if (booking.status === 'cancelled') return false;
      const bookingStart = new Date(booking.startTime);
      const bookingEnd = new Date(booking.endTime);
      return startTime < bookingEnd && endTime > bookingStart;
    });

    if (hasConflict) {
      throw new BadRequestException('This time slot is no longer available');
    }

    const booking: Booking = {
      id: uuidv4(),
      eventTypeId: dto.eventTypeId,
      hostUserId: eventType.userId,
      workspaceId: eventType.workspaceId,
      guestName: dto.guestName,
      guestEmail: dto.guestEmail,
      guestPhone: dto.guestPhone,
      guestCompany: dto.guestCompany,
      guestNotes: dto.guestNotes,
      startTime,
      endTime,
      timezone: dto.timezone,
      location: eventType.location,
      locationValue: eventType.locationValue,
      status: 'confirmed',
      source: dto.source || 'booking_page',
      chatformId: dto.chatformId,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    this.bookings.set(booking.id, booking);
    return booking;
  }

  async getBookings(
    userId: string,
    workspaceId: string,
    dto?: GetBookingsDto,
  ): Promise<Booking[]> {
    let bookings = Array.from(this.bookings.values()).filter(
      (b) => b.hostUserId === userId && b.workspaceId === workspaceId,
    );

    if (dto?.startDate) {
      const start = new Date(dto.startDate);
      bookings = bookings.filter((b) => new Date(b.startTime) >= start);
    }

    if (dto?.endDate) {
      const end = new Date(dto.endDate);
      bookings = bookings.filter((b) => new Date(b.startTime) <= end);
    }

    if (dto?.status) {
      bookings = bookings.filter((b) => b.status === dto.status);
    }

    // Sort by start time (newest first)
    bookings.sort((a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime());

    // Apply pagination
    const offset = dto?.offset || 0;
    const limit = dto?.limit || 50;
    return bookings.slice(offset, offset + limit);
  }

  async getBooking(id: string): Promise<Booking> {
    const booking = this.bookings.get(id);
    if (!booking) {
      throw new NotFoundException('Booking not found');
    }
    return booking;
  }

  async rescheduleBooking(id: string, dto: RescheduleBookingDto): Promise<Booking> {
    const oldBooking = await this.getBooking(id);
    const eventType = await this.getEventType(oldBooking.eventTypeId);

    const newStartTime = new Date(dto.startTime);
    const newEndTime = new Date(newStartTime.getTime() + eventType.duration * 60000);

    // Check for conflicts
    const dateString = newStartTime.toISOString().split('T')[0];
    const existingBookings = await this.getBookingsForDate(
      oldBooking.hostUserId,
      oldBooking.workspaceId,
      dateString,
    );

    const hasConflict = existingBookings.some((booking) => {
      if (booking.id === id || booking.status === 'cancelled') return false;
      const bookingStart = new Date(booking.startTime);
      const bookingEnd = new Date(booking.endTime);
      return newStartTime < bookingEnd && newEndTime > bookingStart;
    });

    if (hasConflict) {
      throw new BadRequestException('This time slot is no longer available');
    }

    // Create new booking linked to old one
    const newBooking: Booking = {
      ...oldBooking,
      id: uuidv4(),
      startTime: newStartTime,
      endTime: newEndTime,
      rescheduledFromId: id,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    // Cancel old booking
    oldBooking.status = 'cancelled';
    oldBooking.cancellationReason = dto.reason || 'Rescheduled';
    oldBooking.updatedAt = new Date();
    this.bookings.set(id, oldBooking);

    // Save new booking
    this.bookings.set(newBooking.id, newBooking);

    return newBooking;
  }

  async cancelBooking(id: string, reason?: string): Promise<Booking> {
    const booking = await this.getBooking(id);

    booking.status = 'cancelled';
    booking.cancellationReason = reason;
    booking.updatedAt = new Date();

    this.bookings.set(id, booking);
    return booking;
  }

  async markBookingCompleted(id: string): Promise<Booking> {
    const booking = await this.getBooking(id);

    booking.status = 'completed';
    booking.updatedAt = new Date();

    this.bookings.set(id, booking);
    return booking;
  }

  async markBookingNoShow(id: string): Promise<Booking> {
    const booking = await this.getBooking(id);

    booking.status = 'no_show';
    booking.updatedAt = new Date();

    this.bookings.set(id, booking);
    return booking;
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
}
