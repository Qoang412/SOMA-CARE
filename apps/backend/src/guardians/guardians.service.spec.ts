import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { ForbiddenException } from '@nestjs/common';
import { Types } from 'mongoose';

import { GuardiansService } from './guardians.service.js';
import { Student } from '../students/schemas/student.schema.js';
import { UsersService } from '../users/users.service.js';
import { UserRole } from '../users/enums/user-role.enum.js';

describe('GuardiansService', () => {
  let service: GuardiansService;
  let usersService: {
    findById: ReturnType<typeof vi.fn>;
  };
  let studentModel: {
    find: ReturnType<typeof vi.fn>;
  };

  const guardianId = new Types.ObjectId().toString();

  const guardian = {
    _id: new Types.ObjectId(guardianId),
    firstName: 'John',
    lastName: 'Doe',
    email: 'john@example.com',
    phone: '0700000000',
    role: UserRole.GUARDIAN,
    isActive: true,
  };

  beforeEach(async () => {
    usersService = {
      findById: vi.fn(),
    };

    studentModel = {
      find: vi.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GuardiansService,
        {
          provide: getModelToken(Student.name),
          useValue: studentModel,
        },
        {
          provide: UsersService,
          useValue: usersService,
        },
      ],
    }).compile();

    service = module.get<GuardiansService>(GuardiansService);
  });

  describe('getAuthorizedGuardian', () => {
    it('should reject an invalid user ID', async () => {
      await expect(
        service.getMyProfile('invalid-id'),
      ).rejects.toBeInstanceOf(ForbiddenException);

      expect(usersService.findById).not.toHaveBeenCalled();
    });

    it('should reject a missing guardian account', async () => {
      usersService.findById.mockResolvedValue(null);

      await expect(
        service.getMyProfile(guardianId),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('should reject an inactive guardian account', async () => {
      usersService.findById.mockResolvedValue({
        ...guardian,
        isActive: false,
      });

      await expect(
        service.getMyProfile(guardianId),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('should reject users who are not guardians', async () => {
      usersService.findById.mockResolvedValue({
        ...guardian,
        role: UserRole.STUDENT,
      });

      await expect(
        service.getMyProfile(guardianId),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });
  });

  describe('getMyProfile', () => {
    it('should return the authenticated guardian profile', async () => {
      usersService.findById.mockResolvedValue(guardian);

      const result = await service.getMyProfile(guardianId);

      expect(result).toEqual({
        id: guardianId,
        firstName: 'John',
        lastName: 'Doe',
        email: 'john@example.com',
        phone: '0700000000',
        role: UserRole.GUARDIAN,
      });

      expect(usersService.findById).toHaveBeenCalledWith(guardianId);
    });
  });

  describe('getMyStudents', () => {
    it('should return only the guardian’s active students with selected fields', async () => {
      usersService.findById.mockResolvedValue(guardian);

      const students = [
        {
          firstName: 'Jane',
          lastName: 'Doe',
          admissionNumber: 'SC001',
        },
      ];

      const exec = vi.fn().mockResolvedValue(students);
      const sort = vi.fn().mockReturnValue({ exec });
      const select = vi.fn().mockReturnValue({ sort });

      studentModel.find.mockReturnValue({ select });

      const result = await service.getMyStudents(guardianId);

      expect(result).toEqual(students);

      expect(studentModel.find).toHaveBeenCalledWith({
        guardianId: new Types.ObjectId(guardianId),
        isActive: true,
      });

      expect(select).toHaveBeenCalledWith(
        'firstName lastName admissionNumber schoolId className createdAt',
      );

      expect(sort).toHaveBeenCalledWith({ createdAt: -1 });
      expect(exec).toHaveBeenCalled();
    });
  });
});
