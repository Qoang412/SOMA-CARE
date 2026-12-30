import {
  Controller,
  Get,
  Req,
  UseGuards,
} from '@nestjs/common';

import { AuthGuard } from '@nestjs/passport';
import type { Request } from 'express';

import { GuardiansService } from './guardians.service.js';

interface AuthenticatedRequest extends Request {
  user: {
    id: string;
    email: string;
    role: string;
  };
}

@Controller('guardians')
@UseGuards(AuthGuard('jwt'))
export class GuardiansController {
  constructor(
    private readonly guardiansService: GuardiansService,
  ) {}

  @Get('me')
  getMyProfile(@Req() req: AuthenticatedRequest) {
    return this.guardiansService.getMyProfile(req.user.id);
  }

  @Get('me/students')
  getMyStudents(@Req() req: AuthenticatedRequest) {
    return this.guardiansService.getMyStudents(req.user.id);
  }
}
