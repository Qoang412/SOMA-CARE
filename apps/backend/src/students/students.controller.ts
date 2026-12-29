import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';

import { AuthGuard } from '@nestjs/passport';
import type { Request } from 'express';

import { StudentsService } from './students.service.js';
import { CreateStudentDto } from './dto/create-student.dto.js';

interface AuthenticatedRequest extends Request {
  user: {
    id: string;
    email: string;
    role: string;
  };
}

@Controller('students')
@UseGuards(AuthGuard('jwt'))
export class StudentsController {
  constructor(
    private readonly studentsService: StudentsService,
  ) {}

  @Post()
  create(
    @Body() dto: CreateStudentDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.studentsService.create(dto, req.user.id);
  }

  @Get()
  findAll(@Req() req: AuthenticatedRequest) {
    return this.studentsService.findAll(req.user.id);
  }

  @Get(':id')
  findById(
    @Param('id') id: string,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.studentsService.findById(id, req.user.id);
  }

  @Patch(':id/deactivate')
  deactivate(
    @Param('id') id: string,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.studentsService.deactivate(id, req.user.id);
  }
}
