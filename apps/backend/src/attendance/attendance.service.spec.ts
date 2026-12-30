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
import {
  Attendance,
  AttendanceStatus,
} from './schemas/attendance.schema.js';
import { Student } from '../students/schemas/student.schema.js';
import { School } from '../schools/schemas/school.schema.js';
import { SchoolStatus } from '../schools/enums/school-status.enum.js';
import { UsersService } from '../users/users.service.js';
import { UserRole } from '../users/enums/user-role.enum.js';

describe('AttendanceService', () => {
  let service: AttendanceService;

  const userId = '650000000000000000000001';

  const schoolId = new Types.ObjectId(
    '650000000000000000000002',
  );

  const studentId = '650000000000000000000003';

  const mockSchool = {
    _id: schoolId,
    isActive: true,
    status: SchoolStatus.APPROVED,
  };

  const mockAttendanceModel = {
    create: vi.fn(),
    find: vi.fn(),
  };

  const mockStudentModel = {
    findOne: vi.fn(),
  };

  const mockSchoolModel = {
    findOne: vi.fn(),
    findById: vi.fn(),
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

    mockSchoolModel.findOne.mockReturnValue({
      exec: vi.fn().mockResolvedValue(mockSchool),
    });

    mockSchoolModel.findById.mockReturnValue({
      exec: vi.fn().mockResolvedValue(mockSchool),
    });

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

    const module: TestingModule =
      await Test.createTestingModule({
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
            provide: getModelToken(School.name),
            useValue: mockSchoolModel,
          },
          {
            provide: UsersService,
            useValue: mockUsersService,
          },
        ],
      }).compile();

    service = module.get<AttendanceService>(
      AttendanceService,
    );
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should record attendance for an authorized teacher', async () => {
    await service.create(dto, userId);

    expect(mockSchoolModel.findOne).toHaveBeenCalledWith({
      _id: schoolId,
      isActive: true,
      status: SchoolStatus.APPROVED,
    });

    expect(mockStudentModel.findOne).toHaveBeenCalledWith({
      _id: studentId,
      schoolId,
      isActive: true,
    });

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

  it('should allow an administrator to record attendance for a selected school', async () => {
    mockUsersService.findById.mockResolvedValue({
      ...mockStaff,
      role: UserRole.ADMIN,
      schoolId: undefined,
    });

    await expect(
      service.create(
        {
          ...dto,
          schoolId: schoolId.toString(),
        },
        userId,
      ),
    ).resolves.toBeDefined();
  });

  it('should reject administrators without a school ID', async () => {
    mockUsersService.findById.mockResolvedValue({
      ...mockStaff,
      role: UserRole.ADMIN,
      schoolId: undefined,
    });

    await expect(
      service.create(dto, userId),
    ).rejects.toThrow(BadRequestException);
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

  it('should reject teachers without an assigned school', async () => {
    mockUsersService.findById.mockResolvedValue({
      ...mockStaff,
      schoolId: undefined,
    });

    await expect(
      service.create(dto, userId),
    ).rejects.toThrow(ForbiddenException);
  });

  it('should reject teachers requesting another school', async () => {
    const anotherSchoolId =
      '650000000000000000000004';

    await expect(
      service.create(
        {
          ...dto,
          schoolId: anotherSchoolId,
        },
        userId,
      ),
    ).rejects.toThrow(ForbiddenException);

    expect(mockAttendanceModel.create).not.toHaveBeenCalled();
  });

  it('should reject invalid attendance dates', async () => {
    await expect(
      service.create(
        { ...dto, date: '2026-02-30' },
        userId,
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('should reject a student outside the teacher school', async () => {
    mockStudentModel.findOne.mockReturnValue({
      exec: vi.fn().mockResolvedValue(null),
    });

    await expect(
      service.create(dto, userId),
    ).rejects.toThrow(NotFoundException);

    expect(mockAttendanceModel.create).not.toHaveBeenCalled();
  });

  it('should reject attendance for an unapproved school', async () => {
    // MongoDB should return null when the school is not active and approved.
    mockSchoolModel.findOne.mockReturnValue({
      exec: vi.fn().mockResolvedValue(null),
    });

    await expect(
      service.create(dto, userId),
    ).rejects.toThrow(ForbiddenException);

    expect(mockSchoolModel.findOne).toHaveBeenCalledWith({
      _id: schoolId,
      isActive: true,
      status: SchoolStatus.APPROVED,
    });

    expect(mockAttendanceModel.create).not.toHaveBeenCalled();
  });
  it('should reject attendance retrieval for an inactive or unapproved school', async () => {
    mockSchoolModel.findOne.mockReturnValue({
      exec: vi.fn().mockResolvedValue(null),
    });

    await expect(
      service.findByDate(dto.date, userId),
    ).rejects.toThrow(ForbiddenException);

    expect(mockAttendanceModel.find).not.toHaveBeenCalled();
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
    const records = [
      { studentId, date: dto.date },
    ];

    const exec = vi.fn().mockResolvedValue(records);
    const sort = vi.fn().mockReturnValue({ exec });
    const populate = vi.fn().mockReturnValue({ sort });

    mockAttendanceModel.find.mockReturnValue({
      populate,
    });

    const result = await service.findByDate(
      dto.date,
      userId,
    );

    expect(result).toEqual(records);

    expect(mockSchoolModel.findOne).toHaveBeenCalledWith({
      _id: schoolId,
      isActive: true,
      status: SchoolStatus.APPROVED,
    });

    expect(mockSchoolModel.findById).not.toHaveBeenCalled();

    expect(mockAttendanceModel.find).toHaveBeenCalledWith({
      schoolId,
      date: dto.date,
    });

    expect(populate).toHaveBeenCalled();
    expect(sort).toHaveBeenCalledWith({
      createdAt: -1,
    });
  });

  it('should reject an invalid authenticated user ID', async () => {
    await expect(
      service.create(dto, 'invalid-user-id'),
    ).rejects.toThrow(ForbiddenException);

    expect(mockUsersService.findById).not.toHaveBeenCalled();
  });

  it('should reject an unavailable authenticated user', async () => {
    mockUsersService.findById.mockResolvedValue(null);

    await expect(
      service.create(dto, userId),
    ).rejects.toThrow(ForbiddenException);
  });

  it('should reject an invalid student ID', async () => {
    await expect(
      service.create(
        { ...dto, studentId: 'invalid-student-id' },
        userId,
      ),
    ).rejects.toThrow(NotFoundException);

    expect(mockStudentModel.findOne).not.toHaveBeenCalled();
    expect(mockAttendanceModel.create).not.toHaveBeenCalled();
  });

  it('should reject an invalid administrator school ID', async () => {
    mockUsersService.findById.mockResolvedValue({
      ...mockStaff,
      role: UserRole.ADMIN,
      schoolId: undefined,
    });

    await expect(
      service.create(
        { ...dto, schoolId: 'invalid-school-id' },
        userId,
      ),
    ).rejects.toThrow(BadRequestException);

    expect(mockSchoolModel.findOne).not.toHaveBeenCalled();
  });

  it('should allow a teacher to explicitly request their assigned school', async () => {
    await expect(
      service.create(
        { ...dto, schoolId: schoolId.toString() },
        userId,
      ),
    ).resolves.toBeDefined();

    expect(mockAttendanceModel.create).toHaveBeenCalled();
  });

  it('should reject dates that do not use YYYY-MM-DD format', async () => {
    await expect(
      service.create(
        { ...dto, date: '29-12-2026' },
        userId,
      ),
    ).rejects.toThrow(BadRequestException);

    expect(mockAttendanceModel.create).not.toHaveBeenCalled();
  });

  it('should reject students attempting to retrieve attendance', async () => {
    mockUsersService.findById.mockResolvedValue({
      ...mockStaff,
      role: UserRole.STUDENT,
    });

    await expect(
      service.findByDate(dto.date, userId),
    ).rejects.toThrow(ForbiddenException);

    expect(mockAttendanceModel.find).not.toHaveBeenCalled();
  });

  it('should reject teachers retrieving attendance from another school', async () => {
    await expect(
      service.findByDate(
        dto.date,
        userId,
        '650000000000000000000004',
      ),
    ).rejects.toThrow(ForbiddenException);

    expect(mockSchoolModel.findOne).not.toHaveBeenCalled();
    expect(mockAttendanceModel.find).not.toHaveBeenCalled();
  });

});
