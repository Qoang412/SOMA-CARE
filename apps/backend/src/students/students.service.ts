import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';

import {
  Student,
  StudentDocument,
} from './schemas/student.schema.js';

import { School } from '../schools/schemas/school.schema.js';
import { SchoolStatus } from '../schools/enums/school-status.enum.js';
import { UsersService } from '../users/users.service.js';
import { UserRole } from '../users/enums/user-role.enum.js';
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

  private async getAuthorizedStaff(userId: string) {
    if (!Types.ObjectId.isValid(userId)) {
      throw new ForbiddenException('Invalid authenticated user');
    }

    const user = await this.usersService.findById(userId);

    if (!user || !user.isActive) {
      throw new ForbiddenException('Inactive or unavailable user');
    }

    if (
      user.role !== UserRole.ADMIN &&
      user.role !== UserRole.TEACHER
    ) {
      throw new ForbiddenException(
        'Only teachers and administrators can manage students',
      );
    }

    if (user.role === UserRole.TEACHER && !user.schoolId) {
      throw new ForbiddenException(
        'Your account is not assigned to a school',
      );
    }

    return user;
  }

  async create(
    dto: CreateStudentDto,
    userId: string,
  ): Promise<StudentDocument> {
    const staff = await this.getAuthorizedStaff(userId);

    let schoolId: Types.ObjectId;

    if (staff.role === UserRole.TEACHER) {
      schoolId = staff.schoolId!;

      if (schoolId.toString() !== dto.schoolId) {
        throw new ForbiddenException(
          'You can only register students in your assigned school',
        );
      }
    } else {
      if (!Types.ObjectId.isValid(dto.schoolId)) {
        throw new NotFoundException('Invalid school ID');
      }

      schoolId = new Types.ObjectId(dto.schoolId);
    }

    const school = await this.schoolModel
      .findOne({
        _id: schoolId,
        isActive: true,
        status: SchoolStatus.APPROVED,
      })
      .exec();

    if (!school) {
      throw new NotFoundException('School not found, inactive, or not approved');
    }

    let guardianId: Types.ObjectId | undefined;

    if (dto.guardianId) {
      const guardian = await this.usersService.findById(
        dto.guardianId,
      );

      if (
        !guardian ||
        !guardian.isActive ||
        guardian.role !== UserRole.GUARDIAN
      ) {
        throw new NotFoundException(
          'Active guardian account not found',
        );
      }

      guardianId = new Types.ObjectId(dto.guardianId);
    }

    const admissionNumber = dto.admissionNumber
      .trim()
      .toUpperCase();

    try {
      return await this.studentModel.create({
        firstName: dto.firstName,
        lastName: dto.lastName,
        admissionNumber,
        schoolId,
        className: dto.className,
        guardianId,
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

  async findAll(userId: string): Promise<StudentDocument[]> {
    const staff = await this.getAuthorizedStaff(userId);

    const filter =
      staff.role === UserRole.ADMIN
        ? {}
        : { schoolId: staff.schoolId };

    return this.studentModel
      .find(filter)
      .sort({ createdAt: -1 })
      .exec();
  }

  async findById(
    id: string,
    userId: string,
  ): Promise<StudentDocument> {
    const staff = await this.getAuthorizedStaff(userId);

    if (!Types.ObjectId.isValid(id)) {
      throw new NotFoundException('Invalid student ID');
    }

    const filter =
      staff.role === UserRole.ADMIN
        ? { _id: id }
        : { _id: id, schoolId: staff.schoolId };

    const student = await this.studentModel
      .findOne(filter)
      .exec();

    if (!student) {
      throw new NotFoundException('Student not found');
    }

    return student;
  }

  async deactivate(
    id: string,
    userId: string,
  ): Promise<StudentDocument> {
    const staff = await this.getAuthorizedStaff(userId);

    if (!Types.ObjectId.isValid(id)) {
      throw new NotFoundException('Invalid student ID');
    }

    const filter =
      staff.role === UserRole.ADMIN
        ? { _id: id }
        : { _id: id, schoolId: staff.schoolId };

    const student = await this.studentModel
      .findOneAndUpdate(
        filter,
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
