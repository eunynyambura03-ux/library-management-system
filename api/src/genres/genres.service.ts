import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateGenreDto } from './dto/create-genre.dto';
import { UpdateGenreDto } from './dto/update-genre.dto';

@Injectable()
export class GenresService {
  constructor(private readonly prisma: PrismaService) {}

  async create(createGenreDto: CreateGenreDto) {
    const existing = await this.prisma.genre.findUnique({
      where: { name: createGenreDto.name.trim() },
    });

    if (existing) {
      throw new ConflictException(`Genre '${createGenreDto.name}' already exists.`);
    }

    return this.prisma.genre.create({
      data: {
        name: createGenreDto.name.trim(),
        description: createGenreDto.description?.trim(),
      },
    });
  }

  async findAll() {
    return this.prisma.genre.findMany({
      orderBy: { name: 'asc' },
      include: {
        _count: {
          select: { books: true },
        },
      },
    });
  }

  async findOne(id: string) {
    const genre = await this.prisma.genre.findUnique({
      where: { id },
      include: {
        books: {
          orderBy: { title: 'asc' },
        },
      },
    });

    if (!genre) {
      throw new NotFoundException(`Genre with ID '${id}' not found.`);
    }

    return genre;
  }

  async update(id: string, updateGenreDto: UpdateGenreDto) {
    await this.findOne(id);

    if (updateGenreDto.name) {
      const duplicate = await this.prisma.genre.findFirst({
        where: {
          name: updateGenreDto.name.trim(),
          NOT: { id },
        },
      });
      if (duplicate) {
        throw new ConflictException(`Genre '${updateGenreDto.name}' already exists.`);
      }
    }

    return this.prisma.genre.update({
      where: { id },
      data: {
        ...(updateGenreDto.name !== undefined && { name: updateGenreDto.name.trim() }),
        ...(updateGenreDto.description !== undefined && {
          description: updateGenreDto.description.trim(),
        }),
      },
    });
  }

  async remove(id: string) {
    const genre = await this.prisma.genre.findUnique({
      where: { id },
      include: { _count: { select: { books: true } } },
    });

    if (!genre) {
      throw new NotFoundException(`Genre with ID '${id}' not found.`);
    }

    if (genre._count.books > 0) {
      throw new ConflictException(
        `Cannot delete genre '${genre.name}' because ${genre._count.books} books reference it.`,
      );
    }

    return this.prisma.genre.delete({
      where: { id },
    });
  }
}
