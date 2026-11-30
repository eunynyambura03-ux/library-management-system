import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BorrowStatus, Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBorrowRequestDto } from './dto/create-borrow-request.dto';
import { UpdateBorrowRequestDto } from './dto/update-borrow-request.dto';
import { calculateFine, DEFAULT_FINE_RATE_PER_DAY } from './fine-calculator';

const DEFAULT_LOAN_DAYS = 14;

const BORROW_INCLUDE = {
  book: {
    select: {
      id: true,
      title: true,
      author: true,
      isbn: true,
      availableCopies: true,
      totalCopies: true,
      genre: {
        select: {
          id: true,
          name: true,
        },
      },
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
export class BorrowRequestsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, dto: CreateBorrowRequestDto) {
    const rawIds = [
      ...(dto.bookId ? [dto.bookId] : []),
      ...(dto.bookIds ?? []),
    ];
    const requestedBookIds = Array.from(new Set(rawIds));

    if (requestedBookIds.length === 0) {
      throw new BadRequestException(
        'Provide either bookId or a non-empty bookIds array.',
      );
    }

    const defaultDueDate = new Date();
    defaultDueDate.setDate(defaultDueDate.getDate() + DEFAULT_LOAN_DAYS);
    const dueDate = dto.dueDate ? new Date(dto.dueDate) : defaultDueDate;

    if (Number.isNaN(dueDate.getTime())) {
      throw new BadRequestException('Invalid dueDate provided.');
    }

    const createdRequests = await this.prisma.$transaction(async (tx) => {
      const books = await tx.book.findMany({
        where: { id: { in: requestedBookIds } },
      });

      if (books.length !== requestedBookIds.length) {
        const foundIds = new Set(books.map((b) => b.id));
        const missingIds = requestedBookIds.filter((id) => !foundIds.has(id));
        throw new NotFoundException(
          `Book(s) not found: ${missingIds.join(', ')}`,
        );
      }

      const unavailable = books.filter((b) => b.availableCopies < 1);
      if (unavailable.length > 0) {
        throw new BadRequestException(
          `No available copies left for: ${unavailable.map((b) => b.title).join(', ')}`,
        );
      }

      const created = [];
      for (const bookId of requestedBookIds) {
        const record = await tx.borrowRequest.create({
          data: {
            userId,
            bookId,
            dueDate,
            notes: dto.notes?.trim() || null,
            status: BorrowStatus.PENDING,
          },
          include: BORROW_INCLUDE,
        });
        created.push(record);
      }

      return created;
    });

    return {
      count: createdRequests.length,
      requests: createdRequests,
    };
  }

  async findAll(userId: string, role: Role, status?: BorrowStatus) {
    return this.prisma.borrowRequest.findMany({
      where: {
        ...(role === Role.LIBRARIAN ? {} : { userId }),
        ...(status ? { status } : {}),
      },
      include: BORROW_INCLUDE,
      orderBy: { requestedAt: 'desc' },
    });
  }

  async findAllAdmin(status?: BorrowStatus) {
    return this.prisma.borrowRequest.findMany({
      where: status ? { status } : undefined,
      include: BORROW_INCLUDE,
      orderBy: { requestedAt: 'desc' },
    });
  }

  async updateStatus(id: string, dto: UpdateBorrowRequestDto) {
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.borrowRequest.findUnique({
        where: { id },
        include: { book: true },
      });

      if (!existing) {
        throw new NotFoundException(`Borrow request ${id} not found.`);
      }

      const nextStatus = dto.status;
      let nextDueDate = dto.dueDate ? new Date(dto.dueDate) : existing.dueDate;
      let nextReturnedAt = existing.returnedAt;
      let nextFineAmount = existing.fineAmount;

      if (
        nextStatus === BorrowStatus.APPROVED &&
        existing.status !== BorrowStatus.APPROVED
      ) {
        if (existing.book.availableCopies < 1) {
          throw new BadRequestException(
            `Cannot approve request: "${existing.book.title}" has no available copies.`,
          );
        }

        if (!nextDueDate) {
          nextDueDate = new Date();
          nextDueDate.setDate(nextDueDate.getDate() + DEFAULT_LOAN_DAYS);
        }

        await tx.book.update({
          where: { id: existing.bookId },
          data: {
            availableCopies: { decrement: 1 },
          },
        });
      }

      if (nextStatus === BorrowStatus.RETURNED) {
        nextReturnedAt = dto.returnedAt ? new Date(dto.returnedAt) : new Date();
        const effectiveDueDate = nextDueDate ?? existing.requestedAt;
        const ratePerDay = dto.ratePerDay ?? DEFAULT_FINE_RATE_PER_DAY;
        nextFineAmount = calculateFine(
          effectiveDueDate,
          nextReturnedAt,
          ratePerDay,
        );

        if (
          existing.status === BorrowStatus.APPROVED ||
          existing.status === BorrowStatus.OVERDUE
        ) {
          const restoredCount = Math.min(
            existing.book.totalCopies,
            existing.book.availableCopies + 1,
          );
          await tx.book.update({
            where: { id: existing.bookId },
            data: { availableCopies: restoredCount },
          });
        }
      }

      if (
        nextStatus === BorrowStatus.REJECTED &&
        (existing.status === BorrowStatus.APPROVED ||
          existing.status === BorrowStatus.OVERDUE)
      ) {
        const restoredCount = Math.min(
          existing.book.totalCopies,
          existing.book.availableCopies + 1,
        );
        await tx.book.update({
          where: { id: existing.bookId },
          data: { availableCopies: restoredCount },
        });
      }

      return tx.borrowRequest.update({
        where: { id },
        data: {
          status: nextStatus,
          dueDate: nextDueDate,
          returnedAt: nextReturnedAt,
          fineAmount: nextFineAmount,
        },
        include: BORROW_INCLUDE,
      });
    });
  }
}
