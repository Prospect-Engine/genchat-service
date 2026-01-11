/**
 * SCHEDULING ENTITIES
 * ====================
 * Core entities for Calendly-style scheduling.
 */

// Event Type - defines what can be booked (15 min call, 30 min demo, etc.)
export interface EventType {
  id: string;
  userId: string;
  workspaceId: string;
  name: string;
  slug: string; // URL-friendly name for booking link
  description?: string;
  duration: number; // in minutes (15, 30, 45, 60)
  color: string;
  location: LocationType;
  locationValue?: string; // Zoom link, phone number, address
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export type LocationType = 'video' | 'phone' | 'in_person' | 'custom';

// Availability - working hours for each day
export interface Availability {
  id: string;
  userId: string;
  workspaceId: string;
  timezone: string;
  weeklyHours: WeeklyHours;
  bufferBefore: number; // minutes before meeting
  bufferAfter: number; // minutes after meeting
  minimumNotice: number; // hours in advance required
  dateOverrides: DateOverride[]; // specific date exceptions
}

export interface WeeklyHours {
  monday: TimeSlot[];
  tuesday: TimeSlot[];
  wednesday: TimeSlot[];
  thursday: TimeSlot[];
  friday: TimeSlot[];
  saturday: TimeSlot[];
  sunday: TimeSlot[];
}

export interface TimeSlot {
  start: string; // "09:00"
  end: string; // "17:00"
}

export interface DateOverride {
  date: string; // "2025-01-15"
  available: boolean;
  slots?: TimeSlot[]; // custom hours for this date
}

// Booking - a scheduled appointment
export interface Booking {
  id: string;
  eventTypeId: string;
  hostUserId: string;
  workspaceId: string;

  // Guest info
  guestName: string;
  guestEmail: string;
  guestPhone?: string;
  guestCompany?: string;
  guestNotes?: string;

  // Scheduling
  startTime: Date;
  endTime: Date;
  timezone: string;
  location: LocationType;
  locationValue?: string;
  meetingUrl?: string;

  // Status
  status: BookingStatus;
  cancellationReason?: string;
  rescheduledFromId?: string;

  // Metadata
  source: BookingSource;
  chatformId?: string; // if booked via chatform
  leadId?: string; // CRM lead ID

  createdAt: Date;
  updatedAt: Date;
}

export type BookingStatus = 'confirmed' | 'cancelled' | 'completed' | 'no_show';
export type BookingSource = 'booking_page' | 'chatform' | 'manual' | 'api';

// Available slot for booking
export interface AvailableSlot {
  start: Date;
  end: Date;
  available: boolean;
}
