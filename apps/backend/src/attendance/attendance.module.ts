import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import { AttendanceController } from './attendance.controller.js';
import { AttendanceService } from './attendance.service.js';

import {
  Attendance,
  AttendanceSchema,
} from './schemas/attendance.schema.js';

import {
  Student,
  StudentSchema,
} from '../students/schemas/student.schema.js';

import { AuthModule } from '../auth/auth.module.js';
import { UsersModule } from '../users/users.module.js';

@Module({
  imports: [
    AuthModule,
    UsersModule,

    MongooseModule.forFeature([
      { name: Attendance.name, schema: AttendanceSchema },
      { name: Student.name, schema: StudentSchema },
    ]),
  ],

  controllers: [AttendanceController],
  providers: [AttendanceService],
  exports: [AttendanceService],
})
export class AttendanceModule {}
