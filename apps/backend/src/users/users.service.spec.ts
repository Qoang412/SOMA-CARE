import {
  ConflictException,
  Injectable,
} from '@nestjs/common';

import { UserRole } from '../users/enums/user-role.enum';

@Injectable()
export class AuthService {

  createUser() {
    const newUser = {
      role: UserRole.STUDENT,
    };

    return newUser;
  }

}