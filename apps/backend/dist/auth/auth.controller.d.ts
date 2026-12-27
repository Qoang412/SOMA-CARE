import { AuthService } from './auth.service.js';
import { CreateUserDto } from '../users/dto/create-user.dto.js';
export declare class AuthController {
    private readonly authService;
    constructor(authService: AuthService);
    register(dto: CreateUserDto): Promise<{
        firstName: string;
        lastName: string;
        email: string;
        phone?: string;
        role: import("../users/enums/user-role.enum.js").UserRole;
        schoolId?: import("mongoose").Types.ObjectId;
        isActive: boolean;
        _id: import("mongoose").Types.ObjectId;
        __v: number;
    }>;
}
