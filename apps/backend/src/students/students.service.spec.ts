import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';

import { StudentsService } from './students.service.js';
import { Student } from './schemas/student.schema.js';
import { School } from '../schools/schemas/school.schema.js';
import { UsersService } from '../users/users.service.js';

describe('StudentsService', () => {
  let service: StudentsService;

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
    const module: TestingModule = await Test.createTestingModule({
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
});
