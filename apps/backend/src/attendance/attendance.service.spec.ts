import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { Types } from 'mongoose';

import { AttendanceService } from './attendance.service.js';
import { Attendance, AttendanceStatus } from './schemas/attendance.schema.js';
import { Student } from '../students/schemas/student.schema.js';
import { UsersService } from '../users/users.service.js';
import { UserRole } from '../users/enums/user-role.enum.js';

describe('AttendanceService', () => {
  let service: AttendanceService;

  const userId = '650000000000000000000001';
  const schoolId = new Types.ObjectId(
    '650000000000000000000002',
  );
  const studentId = '650000000000000000000003';

  const mockAttendanceModel = {
    create: vi.fn(),
    find: vi.fn(),
  };

  const mockStudentModel = {
    findOne: vi.fn(),
  };

  const mockUsersService = {
    findById: vi.fn(),
  };

  const mockStaff = {
    _id: new Types.ObjectId(userId),
    isActive: true,
    role: UserRole.TEACHER,
    schoolId,
  };

  const mockStudent = {
    _id: new Types.ObjectId(studentId),
    schoolId,
    isActive: true,
  };

  const dto = {
    studentId,
    date: '2026-12-29',
    status: AttendanceStatus.PRESENT,
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    mockUsersService.findById.mockResolvedValue(mockStaff);

    mockStudentModel.findOne.mockReturnValue({
      exec: vi.fn().mockResolvedValue(mockStudent),
    });

    mockAttendanceModel.create.mockResolvedValue({
      studentId: mockStudent._id,
      schoolId,
      date: dto.date,
      status: dto.status,
      recordedBy: new Types.ObjectId(userId),
    });

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AttendanceService,
        {
          provide: getModelToken(Attendance.name),
          useValue: mockAttendanceModel,
        },
        {
          provide: getModelToken(Student.name),
          useValue: mockStudentModel,
        },
        {
          provide: UsersService,
          useValue: mockUsersService,
        },
      ],
    }).compile();

    service = module.get<AttendanceService>(AttendanceService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should record attendance for an authorized teacher', async () => {
    await service.create(dto, userId);

    expect(mockAttendanceModel.create).toHaveBeenCalledWith(
      expect.objectContaining({
        studentId: mockStudent._id,
        schoolId,
        date: dto.date,
        status: dto.status,
        recordedBy: expect.any(Types.ObjectId),
      }),
    );
  });

  it('should allow an administrator to record attendance', async () => {
    mockUsersService.findById.mockResolvedValue({
      ...mockStaff,
      role: UserRole.ADMIN,
    });

    await expect(
      service.create(dto, userId),
    ).resolves.toBeDefined();
  });

  it('should reject students attempting to record attendance', async () => {
    mockUsersService.findById.mockResolvedValue({
      ...mockStaff,
      role: UserRole.STUDENT,
    });

    await expect(
      service.create(dto, userId),
    ).rejects.toThrow(ForbiddenException);
  });

  it('should reject inactive staff', async () => {
    mockUsersService.findById.mockResolvedValue({
      ...mockStaff,
      isActive: false,
    });

    await expect(
      service.create(dto, userId),
    ).rejects.toThrow(ForbiddenException);
  });

  it('should reject staff without an assigned school', async () => {
    mockUsersService.findById.mockResolvedValue({
      ...mockStaff,
      schoolId: undefined,
    });

    await expect(
      service.create(dto, userId),
    ).rejects.toThrow(ForbiddenException);
  });

  it('should reject an invalid attendance date', async () => {
    await expect(
      service.create(
        { ...dto, date: '2026-02-30' },
        userId,
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('should reject a student outside the staff member school', async () => {
    mockStudentModel.findOne.mockReturnValue({
      exec: vi.fn().mockResolvedValue(null),
    });

    await expect(
      service.create(dto, userId),
    ).rejects.toThrow(NotFoundException);

    expect(mockAttendanceModel.create).not.toHaveBeenCalled();
  });

  it('should reject duplicate attendance records', async () => {
    mockAttendanceModel.create.mockRejectedValue({
      code: 11000,
    });

    await expect(
      service.create(dto, userId),
    ).rejects.toThrow(ConflictException);
  });

  it('should retrieve attendance records for the correct school and date', async () => {
    const records = [{ studentId, date: dto.date }];

    const exec = vi.fn().mockResolvedValue(records);
    const sort = vi.fn().mockReturnValue({ exec });
    const populate = vi.fn().mockReturnValue({ sort });

    mockAttendanceModel.find.mockReturnValue({ populate });

    const result = await service.findByDate(dto.date, userId);

    expect(result).toEqual(records);
    expect(mockAttendanceModel.find).toHaveBeenCalledWith({
      schoolId,
      date: dto.date,
    });
    expect(populate).toHaveBeenCalled();
    expect(sort).toHaveBeenCalledWith({ createdAt: -1 });
  });
});
