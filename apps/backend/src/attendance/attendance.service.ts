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
import { School } from '../schools/schemas/school.schema.js';
import { SchoolStatus } from '../schools/enums/school-status.enum.js';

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
      user.role !== UserRole.TEACHER &&
      user.role !== UserRole.ADMIN
    ) {
      throw new ForbiddenException(
        'Only teachers and administrators can manage attendance',
      );
    }

    if (user.role === UserRole.TEACHER && !user.schoolId) {
      throw new ForbiddenException(
        'Your account is not assigned to a school',
      );
    }

    return user;
  }

  private resolveSchoolId(
    staff: { role: UserRole; schoolId?: Types.ObjectId },
    requestedSchoolId?: string,
  ): Types.ObjectId {
    if (staff.role === UserRole.TEACHER) {
      const assignedSchoolId = staff.schoolId!;

      if (
        requestedSchoolId &&
        requestedSchoolId !== assignedSchoolId.toString()
      ) {
        throw new ForbiddenException(
          'You can only manage attendance in your assigned school',
        );
      }

      return assignedSchoolId;
    }

    if (
      !requestedSchoolId ||
      !Types.ObjectId.isValid(requestedSchoolId)
    ) {
      throw new BadRequestException(
        'Administrators must provide a valid schoolId',
      );
    }

    return new Types.ObjectId(requestedSchoolId);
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

    const schoolId = this.resolveSchoolId(staff, dto.schoolId);

    const school = await this.schoolModel
      .findOne({
        _id: schoolId,
        isActive: true,
        status: SchoolStatus.APPROVED,
      })
      .exec();

    if (!school) {
      throw new ForbiddenException(
        'Attendance can only be recorded for active, approved schools',
      );
    }

    const student = await this.studentModel
      .findOne({
        _id: dto.studentId,
        schoolId,
        isActive: true,
      })
      .exec();

    if (!student) {
      throw new NotFoundException(
        'Active student not found in the selected school',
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
    requestedSchoolId?: string,
  ): Promise<AttendanceDocument[]> {
    const staff = await this.getAuthorizedStaff(userId);

    this.validateAttendanceDate(date);

    const schoolId = this.resolveSchoolId(
      staff,
      requestedSchoolId,
    );

    const school = await this.schoolModel
      .findOne({
        _id: schoolId,
        isActive: true,
        status: SchoolStatus.APPROVED,
      })
      .exec();

    if (!school) {
      throw new ForbiddenException(
        'Attendance is only accessible for active, approved schools',
      );
    }

    return this.attendanceModel
      .find({
        schoolId,
        date,
      })
      .populate(
        'studentId',
        'firstName lastName admissionNumber className',
      )
      .sort({ createdAt: -1 })
      .exec();
  }
}
