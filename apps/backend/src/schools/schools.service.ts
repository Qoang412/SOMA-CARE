import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';

import {
  School,
  SchoolDocument,
} from './schemas/school.schema.js';

import { CreateSchoolDto } from './dto/create-school.dto.js';
import { UpdateSchoolStatusDto } from './dto/update-school-status.dto.js';

@Injectable()
export class SchoolsService {
  constructor(
    @InjectModel(School.name)
    private readonly schoolModel: Model<School>,
  ) {}

  async create(
    dto: CreateSchoolDto,
    registeredBy: Types.ObjectId,
  ): Promise<SchoolDocument> {
    const schoolCode = dto.schoolCode.trim().toUpperCase();

    const existingSchool = await this.schoolModel
      .findOne({ schoolCode })
      .exec();

    if (existingSchool) {
      throw new ConflictException(
        'School code already registered',
      );
    }

    try {
      return await this.schoolModel.create({
        name: dto.name,
        schoolCode,
        address: dto.address,
        contactEmail: dto.contactEmail,
        phone: dto.phone,
        registeredBy,
      });
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 11000
      ) {
        throw new ConflictException(
          'School code already registered',
        );
      }

      throw error;
    }
  }

  async findAll(): Promise<SchoolDocument[]> {
    return this.schoolModel.find().exec();
  }

  async findById(id: string): Promise<SchoolDocument> {
    if (!Types.ObjectId.isValid(id)) {
      throw new NotFoundException('Invalid school ID');
    }

    const school = await this.schoolModel
      .findById(id)
      .exec();

    if (!school) {
      throw new NotFoundException('School not found');
    }

    return school;
  }

  async updateStatus(
    id: string,
    dto: UpdateSchoolStatusDto,
  ): Promise<SchoolDocument> {
    const school = await this.findById(id);

    school.status = dto.status;

    return school.save();
  }
}
