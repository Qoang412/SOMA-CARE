import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';

import { AuthGuard } from '@nestjs/passport';
import type { Request } from 'express';
import { Types } from 'mongoose';

import { SchoolsService } from './schools.service.js';
import { CreateSchoolDto } from './dto/create-school.dto.js';
import { UpdateSchoolStatusDto } from './dto/update-school-status.dto.js';
import { UserRole } from '../users/enums/user-role.enum.js';

interface AuthenticatedRequest extends Request {
  user: {
    id: string;
    email: string;
    role: UserRole;
  };
}

@Controller('schools')
@UseGuards(AuthGuard('jwt'))
export class SchoolsController {
  constructor(
    private readonly schoolsService: SchoolsService,
  ) {}

  private ensureAdmin(req: AuthenticatedRequest): void {
    if (req.user.role !== UserRole.ADMIN) {
      throw new ForbiddenException(
        'Only administrators can access school management',
      );
    }
  }

  @Post()
  async create(
    @Body() dto: CreateSchoolDto,
    @Req() req: AuthenticatedRequest,
  ) {
    this.ensureAdmin(req);

    return this.schoolsService.create(
      dto,
      new Types.ObjectId(req.user.id),
    );
  }

  @Get()
  async findAll(
    @Req() req: AuthenticatedRequest,
  ) {
    this.ensureAdmin(req);

    return this.schoolsService.findAll();
  }

  @Get(':id')
  async findById(
    @Param('id') id: string,
    @Req() req: AuthenticatedRequest,
  ) {
    this.ensureAdmin(req);

    return this.schoolsService.findById(id);
  }

  @Patch(':id/status')
  async updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateSchoolStatusDto,
    @Req() req: AuthenticatedRequest,
  ) {
    this.ensureAdmin(req);

    return this.schoolsService.updateStatus(id, dto);
  }
}
