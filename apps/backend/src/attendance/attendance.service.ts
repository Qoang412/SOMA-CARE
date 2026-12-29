import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';

import {
  Attendance,
  AttendanceDocument,
} from './schemas/attendance.schema.js';

import { Student } from '../students/schemas/student.schema.js';
import { UsersService } from '../users/users.service.js';
import { UserRole } from '../users/enums/user-role.enum.js';
import { CreateAttendanceDto } from './dto/create-attendance.dto.js';

@Injectable()
export class AttendanceService {
  constructor(
    @InjectModel(Attendance.name)
    private readonly attendanceModel: Model<Attendance>,

    @InjectModel(Student.name)
    private readonly studentModel: Model<Student>,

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
      user.role !== UserRole.TEACHER &&
      user.role !== UserRole.ADMIN
    ) {
      throw new ForbiddenException(
        'Only teachers and administrators can manage attendance',
      );
    }

    if (!user.schoolId) {
      throw new ForbiddenException(
        'Your account is not assigned to a school',
      );
    }

    return user;
  }

  private validateAttendanceDate(date: string): void {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      throw new BadRequestException(
        'Date must use YYYY-MM-DD format',
      );
    }

    const parsed = new Date(`${date}T00:00:00.000Z`);

    if (
      Number.isNaN(parsed.getTime()) ||
      parsed.toISOString().slice(0, 10) !== date
    ) {
      throw new BadRequestException('Invalid attendance date');
    }
  }

  async create(
    dto: CreateAttendanceDto,
    userId: string,
  ): Promise<AttendanceDocument> {
    const staff = await this.getAuthorizedStaff(userId);

    this.validateAttendanceDate(dto.date);

    if (!Types.ObjectId.isValid(dto.studentId)) {
      throw new NotFoundException('Invalid student ID');
    }

    const schoolId = staff.schoolId!;

    const student = await this.studentModel.findOne({
      _id: dto.studentId,
      schoolId,
      isActive: true,
    }).exec();

    if (!student) {
      throw new NotFoundException(
        'Active student not found in your school',
      );
    }

    try {
      return await this.attendanceModel.create({
        studentId: student._id,
        schoolId,
        date: dto.date,
        status: dto.status,
        recordedBy: new Types.ObjectId(userId),
      });
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 11000
      ) {
        throw new ConflictException(
          'Attendance has already been recorded for this student on this date',
        );
      }

      throw error;
    }
  }

  async findByDate(
    date: string,
    userId: string,
  ): Promise<AttendanceDocument[]> {
    const staff = await this.getAuthorizedStaff(userId);

    this.validateAttendanceDate(date);

    return this.attendanceModel
      .find({
        schoolId: staff.schoolId,
        date,
      })
      .populate('studentId', 'firstName lastName admissionNumber className')
      .sort({ createdAt: -1 })
      .exec();
  }
}
