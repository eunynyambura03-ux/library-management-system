import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBookDto } from './dto/create-book.dto';
import { UpdateBookDto } from './dto/update-book.dto';

export interface FindAllBooksParams {
  genreId?: string;
  search?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: string;
}

@Injectable()
export class BooksService {
  constructor(private readonly prisma: PrismaService) {}

  async create(createBookDto: CreateBookDto) {
    const genre = await this.prisma.genre.findUnique({
      where: { id: createBookDto.genreId },
    });
    if (!genre) {
      throw new BadRequestException(`Genre '${createBookDto.genreId}' does not exist.`);
    }

    const existingIsbn = await this.prisma.book.findUnique({
      where: { isbn: createBookDto.isbn.trim() },
    });
    if (existingIsbn) {
      throw new ConflictException(`A book with ISBN '${createBookDto.isbn}' already exists.`);
    }

    const availableCopies =
      createBookDto.availableCopies !== undefined
        ? Math.min(createBookDto.availableCopies, createBookDto.totalCopies)
        : createBookDto.totalCopies;

    return this.prisma.book.create({
      data: {
        title: createBookDto.title.trim(),
        author: createBookDto.author.trim(),
        isbn: createBookDto.isbn.trim(),
        totalCopies: createBookDto.totalCopies,
        availableCopies,
        publishedYear: createBookDto.publishedYear,
        genreId: createBookDto.genreId,
      },
      include: {
        genre: true,
      },
    });
  }

  async findAll(params: FindAllBooksParams = {}) {
    const page = Math.max(1, Number(params.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(params.limit) || 10));
    const skip = (page - 1) * limit;
    const take = limit;

    const where: Prisma.BookWhereInput = {};

    if (params.genreId && params.genreId.trim().length > 0) {
      where.genreId = params.genreId.trim();
    }

    if (params.search && params.search.trim().length > 0) {
      const term = params.search.trim();
      where.OR = [
        { title: { contains: term, mode: 'insensitive' } },
        { author: { contains: term, mode: 'insensitive' } },
      ];
    }

    const sortField = params.sortBy === 'author' ? 'author' : 'title';
    const sortDirection: Prisma.SortOrder = params.sortOrder === 'desc' ? 'desc' : 'asc';
    const orderBy: Prisma.BookOrderByWithRelationInput = { [sortField]: sortDirection };

    const [books, total] = await Promise.all([
      this.prisma.book.findMany({
        where,
        skip,
        take,
        orderBy,
        include: {
          genre: true,
        },
      }),
      this.prisma.book.count({ where }),
    ]);

    return {
      data: books,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string) {
    const book = await this.prisma.book.findUnique({
      where: { id },
      include: {
        genre: true,
        reviews: {
          include: {
            user: {
              select: { id: true, name: true, role: true },
            },
          },
        },
      },
    });

    if (!book) {
      throw new NotFoundException(`Book with ID '${id}' not found.`);
    }

    return book;
  }

  async update(id: string, updateBookDto: UpdateBookDto) {
    const existingBook = await this.findOne(id);

    if (updateBookDto.genreId) {
      const genre = await this.prisma.genre.findUnique({
        where: { id: updateBookDto.genreId },
      });
      if (!genre) {
        throw new BadRequestException(`Genre '${updateBookDto.genreId}' does not exist.`);
      }
    }

    if (updateBookDto.isbn) {
      const duplicateIsbn = await this.prisma.book.findFirst({
        where: {
          isbn: updateBookDto.isbn.trim(),
          NOT: { id },
        },
      });
      if (duplicateIsbn) {
        throw new ConflictException(`A book with ISBN '${updateBookDto.isbn}' already exists.`);
      }
    }

    const nextTotal = updateBookDto.totalCopies ?? existingBook.totalCopies;
    let nextAvailable = updateBookDto.availableCopies;
    if (nextAvailable === undefined && updateBookDto.totalCopies !== undefined) {
      const delta = nextTotal - existingBook.totalCopies;
      nextAvailable = Math.max(0, Math.min(nextTotal, existingBook.availableCopies + delta));
    }

    return this.prisma.book.update({
      where: { id },
      data: {
        ...(updateBookDto.title !== undefined && { title: updateBookDto.title.trim() }),
        ...(updateBookDto.author !== undefined && { author: updateBookDto.author.trim() }),
        ...(updateBookDto.isbn !== undefined && { isbn: updateBookDto.isbn.trim() }),
        ...(updateBookDto.publishedYear !== undefined && {
          publishedYear: updateBookDto.publishedYear,
        }),
        ...(updateBookDto.totalCopies !== undefined && { totalCopies: nextTotal }),
        ...(nextAvailable !== undefined && { availableCopies: nextAvailable }),
        ...(updateBookDto.genreId !== undefined && { genreId: updateBookDto.genreId }),
      },
      include: {
        genre: true,
      },
    });
  }

  async remove(id: string) {
    await this.findOne(id);

    return this.prisma.book.delete({
      where: { id },
    });
  }
}
