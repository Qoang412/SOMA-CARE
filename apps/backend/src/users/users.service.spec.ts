import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';

import { UsersService } from './users.service.js';
import { User } from './schemas/user.schema.js';

describe('UsersService', () => {
  let service: UsersService;

  const mockUserModel = {
    findOne: vi.fn(),
    findById: vi.fn(),
    create: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        {
          provide: getModelToken(User.name),
          useValue: mockUserModel,
        },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should find a user by email and include passwordHash', async () => {
    const mockUser = { email: 'student@example.com' };

    const query = {
      select: vi.fn().mockReturnThis(),
      exec: vi.fn().mockResolvedValue(mockUser),
    };

    mockUserModel.findOne.mockReturnValue(query);

    const result = await service.findByEmail('student@example.com');

    expect(mockUserModel.findOne).toHaveBeenCalledWith({
      email: 'student@example.com',
    });

    expect(query.select).toHaveBeenCalledWith('+passwordHash');
    expect(result).toEqual(mockUser);
  });

  it('should find a user by ID', async () => {
    const mockUser = { _id: 'user123' };

    const query = {
      exec: vi.fn().mockResolvedValue(mockUser),
    };

    mockUserModel.findById.mockReturnValue(query);

    const result = await service.findById('user123');

    expect(mockUserModel.findById).toHaveBeenCalledWith('user123');
    expect(result).toEqual(mockUser);
  });

  it('should create a user', async () => {
    const userData = {
      firstName: 'Test',
      lastName: 'Student',
      email: 'student@example.com',
    };

    const mockUser = {
      ...userData,
      _id: 'user123',
    };

    mockUserModel.create.mockResolvedValue(mockUser);

    const result = await service.create(userData);

    expect(mockUserModel.create).toHaveBeenCalledWith(userData);
    expect(result).toEqual(mockUser);
  });
});
