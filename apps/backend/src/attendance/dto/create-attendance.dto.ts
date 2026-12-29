import {
  IsDateString,
  IsEnum,
  IsMongoId,
} from 'class-validator';

import { AttendanceStatus } from '../schemas/attendance.schema.js';

export class CreateAttendanceDto {
  @IsMongoId()
  studentId: string;

  @IsDateString()
  date: string;

  @IsEnum(AttendanceStatus)
  status: AttendanceStatus;
}
