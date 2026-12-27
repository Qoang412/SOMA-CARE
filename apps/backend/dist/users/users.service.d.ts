import { Model } from 'mongoose';
import { User, UserDocument } from './schemas/user.schema.js';
export declare class UsersService {
    private readonly userModel;
    constructor(userModel: Model<User>);
    findByEmail(email: string): Promise<UserDocument | null>;
    create(data: Partial<User>): Promise<UserDocument>;
}
