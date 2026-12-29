import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import {
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Types } from 'mongoose';

import { SchoolsService } from './schools.service.js';
import { School } from './schemas/school.schema.js';
import { SchoolStatus } from './enums/school-status.enum.js';

describe('SchoolsService', () => {
  let service: SchoolsService;

  const schoolId = new Types.ObjectId(
    '650000000000000000000002',
  );

  const registeredBy = new Types.ObjectId(
    '650000000000000000000001',
  );

  const mockSchool = {
    _id: schoolId,
    name: 'SOMA Academy',
    schoolCode: 'SOMA001',
    address: 'Nakuru, Kenya',
    contactEmail: 'school@example.com',
    phone: '0700000000',
    status: SchoolStatus.PENDING,
    isActive: true,
    save: vi.fn(),
  };

  const mockSchoolModel = {
    create: vi.fn(),
    findOne: vi.fn(),
    find: vi.fn(),
    findById: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule =
      await Test.createTestingModule({
        providers: [
          SchoolsService,
          {
            provide: getModelToken(School.name),
            useValue: mockSchoolModel,
          },
        ],
      }).compile();

    service = module.get<SchoolsService>(SchoolsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should create a school with a normalized school code', async () => {
    mockSchoolModel.findOne.mockReturnValue({
      exec: vi.fn().mockResolvedValue(null),
    });

    mockSchoolModel.create.mockResolvedValue(mockSchool);

    const dto = {
      name: 'SOMA Academy',
      schoolCode: ' soma001 ',
      address: 'Nakuru, Kenya',
      contactEmail: 'school@example.com',
      phone: '0700000000',
    };

    await service.create(dto, registeredBy);

    expect(mockSchoolModel.findOne).toHaveBeenCalledWith({
      schoolCode: 'SOMA001',
    });

    expect(mockSchoolModel.create).toHaveBeenCalledWith(
      expect.objectContaining({
        schoolCode: 'SOMA001',
        registeredBy,
      }),
    );
  });

  it('should reject an already registered school code', async () => {
    mockSchoolModel.findOne.mockReturnValue({
      exec: vi.fn().mockResolvedValue(mockSchool),
    });

    await expect(
      service.create(
        {
          name: 'Another School',
          schoolCode: 'SOMA001',
          address: 'Nakuru',
          contactEmail: 'another@example.com',
          phone: '0700000001',
        },
        registeredBy,
      ),
    ).rejects.toThrow(ConflictException);

    expect(mockSchoolModel.create).not.toHaveBeenCalled();
  });

  it('should update a school status', async () => {
    const save = vi.fn().mockResolvedValue({
      ...mockSchool,
      status: SchoolStatus.APPROVED,
    });

    mockSchoolModel.findById.mockReturnValue({
      exec: vi.fn().mockResolvedValue({
        ...mockSchool,
        save,
      }),
    });

    const result = await service.updateStatus(
      schoolId.toString(),
      { status: SchoolStatus.APPROVED },
    );

    expect(save).toHaveBeenCalled();
    expect(result.status).toBe(SchoolStatus.APPROVED);
  });

  it('should reject an invalid school ID when updating status', async () => {
    await expect(
      service.updateStatus(
        'invalid-id',
        { status: SchoolStatus.APPROVED },
      ),
    ).rejects.toThrow(NotFoundException);

    expect(mockSchoolModel.findById).not.toHaveBeenCalled();
  });

  it('should reject a school that does not exist when updating status', async () => {
    mockSchoolModel.findById.mockReturnValue({
      exec: vi.fn().mockResolvedValue(null),
    });

    await expect(
      service.updateStatus(
        schoolId.toString(),
        { status: SchoolStatus.APPROVED },
      ),
    ).rejects.toThrow(NotFoundException);
  });
});
