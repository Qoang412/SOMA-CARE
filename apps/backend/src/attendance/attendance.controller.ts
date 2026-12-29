import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';

import { AuthGuard } from '@nestjs/passport';
import type { Request } from 'express';

import { AttendanceService } from './attendance.service.js';
import { CreateAttendanceDto } from './dto/create-attendance.dto.js';

interface AuthenticatedRequest extends Request {
  user: {
    id: string;
    email: string;
    role: string;
  };
}

@Controller('attendance')
@UseGuards(AuthGuard('jwt'))
export class AttendanceController {
  constructor(
    private readonly attendanceService: AttendanceService,
  ) {}

  @Post()
  create(
    @Body() dto: CreateAttendanceDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.attendanceService.create(
      dto,
      req.user.id,
    );
  }

  @Get(':date')
  findByDate(
    @Param('date') date: string,
    @Query('schoolId') schoolId: string | undefined,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.attendanceService.findByDate(
      date,
      req.user.id,
      schoolId,
    );
  }
}
