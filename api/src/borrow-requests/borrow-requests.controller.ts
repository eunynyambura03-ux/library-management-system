import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { BorrowStatus, Role } from '@prisma/client';
import { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { BorrowRequestsService } from './borrow-requests.service';
import { CreateBorrowRequestDto } from './dto/create-borrow-request.dto';
import { UpdateBorrowRequestDto } from './dto/update-borrow-request.dto';

interface AuthenticatedRequest extends Request {
  user: {
    id: string;
    role: Role;
  };
}

@Controller('borrow-requests')
@UseGuards(JwtAuthGuard)
export class BorrowRequestsController {
  constructor(private readonly borrowRequestsService: BorrowRequestsService) {}

  @Post()
  create(
    @Req() req: AuthenticatedRequest,
    @Body() createBorrowRequestDto: CreateBorrowRequestDto,
  ) {
    return this.borrowRequestsService.create(
      req.user.id,
      createBorrowRequestDto,
    );
  }

  @Get()
  findAll(
    @Req() req: AuthenticatedRequest,
    @Query('status') status?: string,
  ) {
    const parsedStatus = this.parseStatusQuery(status);
    return this.borrowRequestsService.findAll(
      req.user.id,
      req.user.role,
      parsedStatus,
    );
  }

  @Get('admin')
  @UseGuards(RolesGuard)
  @Roles(Role.LIBRARIAN)
  findAllAdmin(@Query('status') status?: string) {
    const parsedStatus = this.parseStatusQuery(status);
    return this.borrowRequestsService.findAllAdmin(parsedStatus);
  }

  @Patch(':id')
  @UseGuards(RolesGuard)
  @Roles(Role.LIBRARIAN)
  updateStatus(
    @Param('id') id: string,
    @Body() updateBorrowRequestDto: UpdateBorrowRequestDto,
  ) {
    return this.borrowRequestsService.updateStatus(id, updateBorrowRequestDto);
  }

  @Patch(':id/status')
  @UseGuards(RolesGuard)
  @Roles(Role.LIBRARIAN)
  updateStatusAlias(
    @Param('id') id: string,
    @Body() updateBorrowRequestDto: UpdateBorrowRequestDto,
  ) {
    return this.borrowRequestsService.updateStatus(id, updateBorrowRequestDto);
  }

  private parseStatusQuery(status?: string): BorrowStatus | undefined {
    if (!status) return undefined;
    if (!Object.values(BorrowStatus).includes(status as BorrowStatus)) {
      throw new BadRequestException(`Invalid borrow status filter: ${status}`);
    }
    return status as BorrowStatus;
  }
}
