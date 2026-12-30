import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Types } from 'mongoose';

import { StudentsService } from './students.service.js';
import { Student } from './schemas/student.schema.js';
import { School } from '../schools/schemas/school.schema.js';
import { SchoolStatus } from '../schools/enums/school-status.enum.js';
import { UsersService } from '../users/users.service.js';
import { UserRole } from '../users/enums/user-role.enum.js';
import { CreateStudentDto } from './dto/create-student.dto.js';

describe('StudentsService', () => {
  let service: StudentsService;

  const userId = '650000000000000000000001';
  const schoolId = new Types.ObjectId(
    '650000000000000000000002',
  );
  const studentId = '650000000000000000000003';
  const guardianId = '650000000000000000000004';

  const mockSchool = {
    _id: schoolId,
    isActive: true,
    status: SchoolStatus.APPROVED,
  };

  const mockTeacher = {
    _id: new Types.ObjectId(userId),
    isActive: true,
    role: UserRole.TEACHER,
    schoolId,
  };

  const mockGuardian = {
    _id: new Types.ObjectId(guardianId),
    isActive: true,
    role: UserRole.GUARDIAN,
  };

  const mockStudent = {
    _id: new Types.ObjectId(studentId),
    firstName: 'Jane',
    lastName: 'Doe',
    admissionNumber: 'SC001',
    schoolId,
    isActive: true,
  };

  const dto = {
    firstName: 'Jane',
    lastName: 'Doe',
    admissionNumber: ' sc001 ',
    schoolId: schoolId.toString(),
    className: 'Primary 5',
  } satisfies CreateStudentDto;

  const mockStudentModel = {
    create: vi.fn(),
    find: vi.fn(),
    findOne: vi.fn(),
    findOneAndUpdate: vi.fn(),
  };

  const mockSchoolModel = {
    findOne: vi.fn(),
  };

  const mockUsersService = {
    findById: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    mockUsersService.findById.mockImplementation(
      async (id: string) => {
        if (id === userId) return mockTeacher;
        if (id === guardianId) return mockGuardian;
        return null;
      },
    );

    mockSchoolModel.findOne.mockReturnValue({
      exec: vi.fn().mockResolvedValue(mockSchool),
    });

    mockStudentModel.create.mockResolvedValue(mockStudent);

    const module: TestingModule =
      await Test.createTestingModule({
        providers: [
          StudentsService,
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

    service = module.get<StudentsService>(StudentsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should register a student for an authorized teacher', async () => {
      await service.create(dto, userId);

      expect(mockSchoolModel.findOne).toHaveBeenCalledWith({
        _id: schoolId,
        isActive: true,
        status: SchoolStatus.APPROVED,
      });

      expect(mockStudentModel.create).toHaveBeenCalledWith({
        firstName: dto.firstName,
        lastName: dto.lastName,
        admissionNumber: 'SC001',
        schoolId,
        className: dto.className,
        guardianId: undefined,
      });
    });

    it('should normalize admission numbers', async () => {
      await service.create(dto, userId);

      expect(mockStudentModel.create).toHaveBeenCalledWith(
        expect.objectContaining({
          admissionNumber: 'SC001',
        }),
      );
    });

    it('should register a student with a valid guardian', async () => {
      await service.create(
        { ...dto, guardianId },
        userId,
      );

      expect(mockUsersService.findById).toHaveBeenCalledWith(
        guardianId,
      );

      expect(mockStudentModel.create).toHaveBeenCalledWith(
        expect.objectContaining({
          guardianId: new Types.ObjectId(guardianId),
        }),
      );
    });

    it('should reject an invalid authenticated user ID', async () => {
      await expect(
        service.create(dto, 'invalid-id'),
      ).rejects.toThrow(ForbiddenException);

      expect(mockUsersService.findById).not.toHaveBeenCalled();
    });

    it('should reject a missing user account', async () => {
      mockUsersService.findById.mockResolvedValue(null);

      await expect(
        service.create(dto, userId),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should reject inactive staff', async () => {
      mockUsersService.findById.mockResolvedValue({
        ...mockTeacher,
        isActive: false,
      });

      await expect(
        service.create(dto, userId),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should reject users who are not teachers or administrators', async () => {
      mockUsersService.findById.mockResolvedValue({
        ...mockTeacher,
        role: UserRole.STUDENT,
      });

      await expect(
        service.create(dto, userId),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should reject teachers without an assigned school', async () => {
      mockUsersService.findById.mockResolvedValue({
        ...mockTeacher,
        schoolId: undefined,
      });

      await expect(
        service.create(dto, userId),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should reject teachers registering students in another school', async () => {
      const anotherSchoolId =
        '650000000000000000000005';

      await expect(
        service.create(
          { ...dto, schoolId: anotherSchoolId },
          userId,
        ),
      ).rejects.toThrow(ForbiddenException);

      expect(mockSchoolModel.findOne).not.toHaveBeenCalled();
      expect(mockStudentModel.create).not.toHaveBeenCalled();
    });

    it('should allow administrators to register students in a selected school', async () => {
      mockUsersService.findById.mockResolvedValue({
        ...mockTeacher,
        role: UserRole.ADMIN,
        schoolId: undefined,
      });

      await service.create(dto, userId);

      expect(mockStudentModel.create).toHaveBeenCalled();
    });

    it('should reject administrators with an invalid school ID', async () => {
      mockUsersService.findById.mockResolvedValue({
        ...mockTeacher,
        role: UserRole.ADMIN,
        schoolId: undefined,
      });

      await expect(
        service.create(
          { ...dto, schoolId: 'invalid-id' },
          userId,
        ),
      ).rejects.toThrow(NotFoundException);

      expect(mockSchoolModel.findOne).not.toHaveBeenCalled();
    });

    it('should reject inactive or unapproved schools', async () => {
      mockSchoolModel.findOne.mockReturnValue({
        exec: vi.fn().mockResolvedValue(null),
      });

      await expect(
        service.create(dto, userId),
      ).rejects.toThrow(NotFoundException);

      expect(mockStudentModel.create).not.toHaveBeenCalled();
    });

    it('should reject a missing guardian account', async () => {
      mockUsersService.findById.mockImplementation(
        async (id: string) => {
          if (id === userId) return mockTeacher;
          return null;
        },
      );

      await expect(
        service.create({ ...dto, guardianId }, userId),
      ).rejects.toThrow(NotFoundException);

      expect(mockStudentModel.create).not.toHaveBeenCalled();
    });

    it('should reject an inactive guardian', async () => {
      mockUsersService.findById.mockImplementation(
        async (id: string) => {
          if (id === userId) return mockTeacher;
          return { ...mockGuardian, isActive: false };
        },
      );

      await expect(
        service.create({ ...dto, guardianId }, userId),
      ).rejects.toThrow(NotFoundException);
    });

    it('should reject a user who is not a guardian', async () => {
      mockUsersService.findById.mockImplementation(
        async (id: string) => {
          if (id === userId) return mockTeacher;
          return { ...mockGuardian, role: UserRole.STUDENT };
        },
      );

      await expect(
        service.create({ ...dto, guardianId }, userId),
      ).rejects.toThrow(NotFoundException);
    });

    it('should reject duplicate admission numbers', async () => {
      mockStudentModel.create.mockRejectedValue({
        code: 11000,
      });

      await expect(
        service.create(dto, userId),
      ).rejects.toThrow(ConflictException);
    });

    it('should propagate unexpected database errors', async () => {
      const databaseError = new Error('Database unavailable');

      mockStudentModel.create.mockRejectedValue(databaseError);

      await expect(
        service.create(dto, userId),
      ).rejects.toThrow(databaseError);
    });
  });

  describe('findAll', () => {
    it('should return students belonging to the teacher school', async () => {
      const records = [mockStudent];

      const exec = vi.fn().mockResolvedValue(records);
      const sort = vi.fn().mockReturnValue({ exec });

      mockStudentModel.find.mockReturnValue({ sort });

      const result = await service.findAll(userId);

      expect(result).toEqual(records);

      expect(mockStudentModel.find).toHaveBeenCalledWith({
        schoolId,
      });

      expect(sort).toHaveBeenCalledWith({
        createdAt: -1,
      });
    });

    it('should allow administrators to retrieve all students', async () => {
      mockUsersService.findById.mockResolvedValue({
        ...mockTeacher,
        role: UserRole.ADMIN,
      });

      const exec = vi.fn().mockResolvedValue([mockStudent]);
      const sort = vi.fn().mockReturnValue({ exec });

      mockStudentModel.find.mockReturnValue({ sort });

      await service.findAll(userId);

      expect(mockStudentModel.find).toHaveBeenCalledWith({});
    });
  });

  describe('findById', () => {
    it('should return a student belonging to the teacher school', async () => {
      const exec = vi.fn().mockResolvedValue(mockStudent);

      mockStudentModel.findOne.mockReturnValue({ exec });

      const result = await service.findById(
        studentId,
        userId,
      );

      expect(result).toEqual(mockStudent);

      expect(mockStudentModel.findOne).toHaveBeenCalledWith({
        _id: studentId,
        schoolId,
      });
    });

    it('should reject an invalid student ID', async () => {
      await expect(
        service.findById('invalid-id', userId),
      ).rejects.toThrow(NotFoundException);

      expect(mockStudentModel.findOne).not.toHaveBeenCalled();
    });

    it('should reject students outside the teacher school', async () => {
      mockStudentModel.findOne.mockReturnValue({
        exec: vi.fn().mockResolvedValue(null),
      });

      await expect(
        service.findById(studentId, userId),
      ).rejects.toThrow(NotFoundException);

      expect(mockStudentModel.findOne).toHaveBeenCalledWith({
        _id: studentId,
        schoolId,
      });
    });

    it('should allow administrators to retrieve students by ID', async () => {
      mockUsersService.findById.mockResolvedValue({
        ...mockTeacher,
        role: UserRole.ADMIN,
      });

      mockStudentModel.findOne.mockReturnValue({
        exec: vi.fn().mockResolvedValue(mockStudent),
      });

      await service.findById(studentId, userId);

      expect(mockStudentModel.findOne).toHaveBeenCalledWith({
        _id: studentId,
      });
    });
  });

  describe('deactivate', () => {
    it('should deactivate a student in the teacher school', async () => {
      const deactivatedStudent = {
        ...mockStudent,
        isActive: false,
      };

      mockStudentModel.findOneAndUpdate.mockReturnValue({
        exec: vi.fn().mockResolvedValue(deactivatedStudent),
      });

      const result = await service.deactivate(
        studentId,
        userId,
      );

      expect(result).toEqual(deactivatedStudent);

      expect(mockStudentModel.findOneAndUpdate).toHaveBeenCalledWith(
        { _id: studentId, schoolId },
        { isActive: false },
        { new: true, runValidators: true },
      );
    });

    it('should reject an invalid student ID', async () => {
      await expect(
        service.deactivate('invalid-id', userId),
      ).rejects.toThrow(NotFoundException);

      expect(
        mockStudentModel.findOneAndUpdate,
      ).not.toHaveBeenCalled();
    });

    it('should prevent teachers from deactivating students in another school', async () => {
      mockStudentModel.findOneAndUpdate.mockReturnValue({
        exec: vi.fn().mockResolvedValue(null),
      });

      await expect(
        service.deactivate(studentId, userId),
      ).rejects.toThrow(NotFoundException);

      expect(mockStudentModel.findOneAndUpdate).toHaveBeenCalledWith(
        { _id: studentId, schoolId },
        { isActive: false },
        { new: true, runValidators: true },
      );
    });

    it('should allow administrators to deactivate students', async () => {
      mockUsersService.findById.mockResolvedValue({
        ...mockTeacher,
        role: UserRole.ADMIN,
      });

      mockStudentModel.findOneAndUpdate.mockReturnValue({
        exec: vi.fn().mockResolvedValue({
          ...mockStudent,
          isActive: false,
        }),
      });

      await service.deactivate(studentId, userId);

      expect(mockStudentModel.findOneAndUpdate).toHaveBeenCalledWith(
        { _id: studentId },
        { isActive: false },
        { new: true, runValidators: true },
      );
    });

    it('should reject deactivation when the student does not exist', async () => {
      mockStudentModel.findOneAndUpdate.mockReturnValue({
        exec: vi.fn().mockResolvedValue(null),
      });

      await expect(
        service.deactivate(studentId, userId),
      ).rejects.toThrow(NotFoundException);
    });
  });
});
