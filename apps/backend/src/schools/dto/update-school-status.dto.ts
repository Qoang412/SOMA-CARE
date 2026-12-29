import { IsEnum } from 'class-validator';

import { SchoolStatus } from '../enums/school-status.enum.js';

export class UpdateSchoolStatusDto {
  @IsEnum(SchoolStatus)
  status: SchoolStatus;
}
