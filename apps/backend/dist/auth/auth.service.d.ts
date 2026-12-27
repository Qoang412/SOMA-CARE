import { UsersService } from '../users/users.service.js';
import { CreateUserDto } from '../users/dto/create-user.dto.js';
import { UserRole } from '../users/enums/user-role.enum.js';
export declare class AuthService {
    private readonly usersService;
    constructor(usersService: UsersService);
    register(dto: CreateUserDto): Promise<{
        firstName: string;
        lastName: string;
        email: string;
        phone?: string;
        role: UserRole;
        schoolId?: import("mongoose").Types.ObjectId;
        isActive: boolean;
        _id: import("mongoose").Types.ObjectId;
        __v: number;
    }>;
}
