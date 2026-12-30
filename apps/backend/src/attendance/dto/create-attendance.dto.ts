import {
  IsDateString,
  IsEnum,
  IsMongoId,
  IsOptional,
  Matches,
} from 'class-validator';

import { AttendanceStatus } from '../schemas/attendance.schema.js';

export class CreateAttendanceDto {
  @IsMongoId()
  studentId: string;

  @IsDateString({ strict: true })
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  date: string;

  @IsEnum(AttendanceStatus)
  status: AttendanceStatus;

  @IsOptional()
  @IsMongoId()
  schoolId?: string;
}
