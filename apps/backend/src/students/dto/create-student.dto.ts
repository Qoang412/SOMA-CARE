
import {
  IsMongoId,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export class CreateStudentDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  firstName: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  lastName: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(30)
  admissionNumber: string;

  @IsMongoId()
  schoolId: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  className: string;

  @IsOptional()
  @IsMongoId()
  guardianId?: string;
}
