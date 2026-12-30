import {
  ForbiddenException,
  Injectable,
} from '@nestjs/common';

import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';

import { Student } from '../students/schemas/student.schema.js';
import { UsersService } from '../users/users.service.js';
import { UserRole } from '../users/enums/user-role.enum.js';

@Injectable()
export class GuardiansService {
  constructor(
    @InjectModel(Student.name)
    private readonly studentModel: Model<Student>,

    private readonly usersService: UsersService,
  ) {}

  private async getAuthorizedGuardian(userId: string) {
    if (!Types.ObjectId.isValid(userId)) {
      throw new ForbiddenException('Invalid authenticated user');
    }

    const guardian = await this.usersService.findById(userId);

    if (!guardian || !guardian.isActive) {
      throw new ForbiddenException(
        'Inactive or unavailable guardian account',
      );
    }

    if (guardian.role !== UserRole.GUARDIAN) {
      throw new ForbiddenException(
        'Only guardians can access this resource',
      );
    }

    return guardian;
  }

  async getMyProfile(userId: string) {
    const guardian = await this.getAuthorizedGuardian(userId);

    return {
      id: guardian._id.toString(),
      firstName: guardian.firstName,
      lastName: guardian.lastName,
      email: guardian.email,
      phone: guardian.phone,
      role: guardian.role,
    };
  }

  async getMyStudents(userId: string) {
    await this.getAuthorizedGuardian(userId);

    return this.studentModel
      .find({
        guardianId: new Types.ObjectId(userId),
        isActive: true,
      })
      .select('firstName lastName admissionNumber schoolId className createdAt')
      .sort({ createdAt: -1 })
      .exec();
  }
}
