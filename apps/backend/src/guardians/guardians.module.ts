import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import { GuardiansController } from './guardians.controller.js';
import { GuardiansService } from './guardians.service.js';

import {
  Student,
  StudentSchema,
} from '../students/schemas/student.schema.js';

import { UsersModule } from '../users/users.module.js';
import { AuthModule } from '../auth/auth.module.js';

@Module({
  imports: [
    AuthModule,
    UsersModule,
    MongooseModule.forFeature([
      {
        name: Student.name,
        schema: StudentSchema,
      },
    ]),
  ],
  controllers: [GuardiansController],
  providers: [GuardiansService],
})
export class GuardiansModule {}
