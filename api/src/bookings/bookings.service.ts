import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BookingStatus, Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBookingDto } from './dto/create-booking.dto';

const BOOKING_INCLUDE = {
  space: {
    select: {
      id: true,
      name: true,
      capacity: true,
      location: true,
    },
  },
  user: {
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
    },
  },
} as const;

@Injectable()
export class BookingsService {
  constructor(private readonly prisma: PrismaService) {}

  async getSpaces() {
    return this.prisma.space.findMany({
      orderBy: { name: 'asc' },
    });
  }

  async create(userId: string, dto: CreateBookingDto) {
    const space = await this.prisma.space.findUnique({
      where: { id: dto.spaceId },
    });

    if (!space) {
      throw new NotFoundException(`Study space ${dto.spaceId} not found.`);
    }

    const { dateOnly, startDateTime, endDateTime } = this.parseSlotWindow(
      dto.date,
      dto.startTime,
      dto.endTime,
    );

    if (endDateTime <= startDateTime) {
      throw new BadRequestException(
        'End time must be strictly later than start time.',
      );
    }

    const conflictingBooking = await this.prisma.booking.findFirst({
      where: {
        spaceId: dto.spaceId,
        status: { not: BookingStatus.CANCELLED },
        startTime: { lt: endDateTime },
        endTime: { gt: startDateTime },
      },
    });

    if (conflictingBooking) {
      throw new ConflictException(
        `Space "${space.name}" is already reserved during that time window.`,
      );
    }

    return this.prisma.booking.create({
      data: {
        userId,
        spaceId: dto.spaceId,
        date: dateOnly,
        startTime: startDateTime,
        endTime: endDateTime,
        status: BookingStatus.CONFIRMED,
        notes: dto.notes?.trim() || null,
      },
      include: BOOKING_INCLUDE,
    });
  }

  async findAll(userId: string, role: Role, status?: BookingStatus) {
    return this.prisma.booking.findMany({
      where: {
        ...(role === Role.LIBRARIAN ? {} : { userId }),
        ...(status ? { status } : {}),
      },
      include: BOOKING_INCLUDE,
      orderBy: { startTime: 'asc' },
    });
  }

  async findAllAdmin(status?: BookingStatus) {
    return this.prisma.booking.findMany({
      where: status ? { status } : undefined,
      include: BOOKING_INCLUDE,
      orderBy: { startTime: 'asc' },
    });
  }

  async cancel(id: string, userId: string, role: Role) {
    const existing = await this.prisma.booking.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new NotFoundException(`Booking ${id} not found.`);
    }

    if (existing.userId !== userId && role !== Role.LIBRARIAN) {
      throw new ForbiddenException(
        'You can only cancel your own space reservations.',
      );
    }

    return this.prisma.booking.update({
      where: { id },
      data: { status: BookingStatus.CANCELLED },
      include: BOOKING_INCLUDE,
    });
  }

  async updateStatus(id: string, status: BookingStatus) {
    const existing = await this.prisma.booking.findUnique({
      where: { id },
      include: { space: true },
    });

    if (!existing) {
      throw new NotFoundException(`Booking ${id} not found.`);
    }

    if (
      status === BookingStatus.CONFIRMED &&
      existing.status === BookingStatus.CANCELLED
    ) {
      const conflict = await this.prisma.booking.findFirst({
        where: {
          id: { not: id },
          spaceId: existing.spaceId,
          status: { not: BookingStatus.CANCELLED },
          startTime: { lt: existing.endTime },
          endTime: { gt: existing.startTime },
        },
      });

      if (conflict) {
        throw new ConflictException(
          `Cannot re-confirm booking: "${existing.space.name}" now has an overlapping reservation.`,
        );
      }
    }

    return this.prisma.booking.update({
      where: { id },
      data: { status },
      include: BOOKING_INCLUDE,
    });
  }

  private parseSlotWindow(
    dateInput: string,
    startInput: string,
    endInput: string,
  ) {
    const datePart = dateInput.includes('T')
      ? dateInput.split('T')[0]
      : dateInput.trim();
    const dateOnly = new Date(`${datePart}T00:00:00.000Z`);

    if (Number.isNaN(dateOnly.getTime())) {
      throw new BadRequestException('Invalid booking date format.');
    }

    const startDateTime = this.combineDateAndTime(datePart, startInput);
    const endDateTime = this.combineDateAndTime(datePart, endInput);

    return { dateOnly, startDateTime, endDateTime };
  }

  private combineDateAndTime(datePart: string, timeInput: string): Date {
    const trimmed = timeInput.trim();
    const parsed = trimmed.includes('T')
      ? new Date(trimmed)
      : new Date(
          `${datePart}T${trimmed.length === 5 ? `${trimmed}:00` : trimmed}.000Z`,
        );

    if (Number.isNaN(parsed.getTime())) {
      throw new BadRequestException(`Invalid time value: ${timeInput}`);
    }

    return parsed;
  }
}
