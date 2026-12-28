import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';

import {
  Student,
  StudentDocument,
} from './schemas/student.schema.js';

import {
  School,
} from '../schools/schemas/school.schema.js';

import { UsersService } from '../users/users.service.js';
import { CreateStudentDto } from './dto/create-student.dto.js';

@Injectable()
export class StudentsService {
  constructor(
    @InjectModel(Student.name)
    private readonly studentModel: Model<Student>,

    @InjectModel(School.name)
    private readonly schoolModel: Model<School>,

    private readonly usersService: UsersService,
  ) {}

  async create(dto: CreateStudentDto): Promise<StudentDocument> {
    const school = await this.schoolModel
      .findById(dto.schoolId)
      .exec();

    if (!school || !school.isActive) {
      throw new NotFoundException(
        'School not found or inactive',
      );
    }

    if (dto.guardianId) {
      const guardian = await this.usersService.findById(
        dto.guardianId,
      );

      if (!guardian || !guardian.isActive) {
        throw new NotFoundException(
          'Guardian not found or inactive',
        );
      }
    }

    const admissionNumber = dto.admissionNumber
      .trim()
      .toUpperCase();

    try {
      return await this.studentModel.create({
        ...dto,
        admissionNumber,
        schoolId: new Types.ObjectId(dto.schoolId),
        guardianId: dto.guardianId
          ? new Types.ObjectId(dto.guardianId)
          : undefined,
      });
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 11000
      ) {
        throw new ConflictException(
          'Admission number already exists in this school',
        );
      }

      throw error;
    }
  }

  async findAll(): Promise<StudentDocument[]> {
    return this.studentModel
      .find()
      .sort({ createdAt: -1 })
      .exec();
  }

  async findById(id: string): Promise<StudentDocument> {
    if (!Types.ObjectId.isValid(id)) {
      throw new NotFoundException('Invalid student ID');
    }

    const student = await this.studentModel
      .findById(id)
      .exec();

    if (!student) {
      throw new NotFoundException('Student not found');
    }

    return student;
  }

  async deactivate(id: string): Promise<StudentDocument> {
    if (!Types.ObjectId.isValid(id)) {
      throw new NotFoundException('Invalid student ID');
    }

    const student = await this.studentModel
      .findByIdAndUpdate(
        id,
        { isActive: false },
        { new: true, runValidators: true },
      )
      .exec();

    if (!student) {
      throw new NotFoundException('Student not found');
    }

    return student;
  }
}
