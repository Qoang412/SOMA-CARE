import {
  IsEmail,
  IsNotEmpty,
  IsString,
  MaxLength,
} from 'class-validator';

export class CreateSchoolDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(30)
  schoolCode: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  address: string;

  @IsEmail()
  @IsNotEmpty()
  @MaxLength(120)
  contactEmail: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  phone: string;
}
