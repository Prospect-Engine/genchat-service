/**
 * SCHEDULING DTOs
 * ================
 * Data transfer objects for scheduling API.
 */

import { IsString, IsNumber, IsOptional, IsEnum, IsBoolean, IsArray, IsEmail, Min, Max } from 'class-validator';
import { LocationType, BookingSource } from '../entities/scheduling.entity';

// ============================================
// EVENT TYPE DTOs
// ============================================

export class CreateEventTypeDto {
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsNumber()
  @Min(5)
  @Max(480)
  duration: number; // 5 min to 8 hours

  @IsOptional()
  @IsString()
  color?: string;

  @IsEnum(['video', 'phone', 'in_person', 'custom'])
  location: LocationType;

  @IsOptional()
  @IsString()
  locationValue?: string;
}

export class UpdateEventTypeDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsNumber()
  @Min(5)
  @Max(480)
  duration?: number;

  @IsOptional()
  @IsString()
  color?: string;

  @IsOptional()
  @IsEnum(['video', 'phone', 'in_person', 'custom'])
  location?: LocationType;

  @IsOptional()
  @IsString()
  locationValue?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

// ============================================
// AVAILABILITY DTOs
// ============================================

export class TimeSlotDto {
  @IsString()
  start: string; // "09:00"

  @IsString()
  end: string; // "17:00"
}

export class WeeklyHoursDto {
  @IsArray()
  monday: TimeSlotDto[];

  @IsArray()
  tuesday: TimeSlotDto[];

  @IsArray()
  wednesday: TimeSlotDto[];

  @IsArray()
  thursday: TimeSlotDto[];

  @IsArray()
  friday: TimeSlotDto[];

  @IsArray()
  saturday: TimeSlotDto[];

  @IsArray()
  sunday: TimeSlotDto[];
}

export class UpdateAvailabilityDto {
  @IsOptional()
  @IsString()
  timezone?: string;

  @IsOptional()
  weeklyHours?: WeeklyHoursDto;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(120)
  bufferBefore?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(120)
  bufferAfter?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(168) // up to 1 week
  minimumNotice?: number;
}

export class DateOverrideDto {
  @IsString()
  date: string; // "2025-01-15"

  @IsBoolean()
  available: boolean;

  @IsOptional()
  @IsArray()
  slots?: TimeSlotDto[];
}

// ============================================
// BOOKING DTOs
// ============================================

export class CreateBookingDto {
  @IsString()
  eventTypeId: string;

  @IsString()
  guestName: string;

  @IsEmail()
  guestEmail: string;

  @IsOptional()
  @IsString()
  guestPhone?: string;

  @IsOptional()
  @IsString()
  guestCompany?: string;

  @IsOptional()
  @IsString()
  guestNotes?: string;

  @IsString()
  startTime: string; // ISO date string

  @IsString()
  timezone: string;

  @IsOptional()
  @IsEnum(['booking_page', 'chatform', 'manual', 'api'])
  source?: BookingSource;

  @IsOptional()
  @IsString()
  chatformId?: string;
}

export class RescheduleBookingDto {
  @IsString()
  startTime: string; // ISO date string

  @IsOptional()
  @IsString()
  reason?: string;
}

export class CancelBookingDto {
  @IsOptional()
  @IsString()
  reason?: string;
}

// ============================================
// QUERY DTOs
// ============================================

export class GetAvailableSlotsDto {
  @IsString()
  eventTypeId: string;

  @IsString()
  startDate: string; // "2025-01-15"

  @IsString()
  endDate: string; // "2025-01-22"

  @IsOptional()
  @IsString()
  timezone?: string;
}

export class GetBookingsDto {
  @IsOptional()
  @IsString()
  startDate?: string;

  @IsOptional()
  @IsString()
  endDate?: string;

  @IsOptional()
  @IsEnum(['confirmed', 'cancelled', 'completed', 'no_show'])
  status?: string;

  @IsOptional()
  @IsNumber()
  limit?: number;

  @IsOptional()
  @IsNumber()
  offset?: number;
}
