const fs = require('fs');
const path = require('path');

// FIXED: uses current directory since you are already inside the folder
const rootDir = '.'; 

const files = {
  // 1. UPDATE DOMAIN ENTITY
  'src/domain/entities/User.ts': `
export type UserRole = 'admin' | 'tutor' | 'user';

export class User {
  constructor(
    public readonly id: string,
    public readonly firstName: string,
    public readonly lastName: string,
    public readonly email: string,
    public readonly phoneNumber: number,
    public readonly password: string,
    public readonly role: UserRole
  ) {}
}`,

  // 2. UPDATE MONGOOSE MODEL (INFRASTRUCTURE)
  'src/infrastructure/database/UserModel.ts': `import mongoose from 'mongoose';

const UserSchema = new mongoose.Schema({
  firstName: { type: String, required: true },
  lastName: { type: String, required: true },
  email: { type: String, unique: true, required: true },
  phoneNumber: { type: Number, required: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['admin', 'tutor', 'user'], default: 'user' }
});

export const UserModel = mongoose.model('User', UserSchema);`,

  // 3. UPDATE REPOSITORY (INFRASTRUCTURE)
  'src/infrastructure/repositories/MongoUserRepository.ts': `import { IUserRepository } from '../../domain/interfaces/IUserRepository';
import { User } from '../../domain/entities/User';
import { UserModel } from '../database/UserModel';

export class MongoUserRepository implements IUserRepository {
  async findByEmail(email: string): Promise<User | null> {
    const doc = await UserModel.findOne({ email });
    if (!doc) return null;
    
    return new User(
      doc.id, 
      doc.firstName || '', 
      doc.lastName || '',
      doc.email, 
      doc.phoneNumber || 0,
      doc.password, 
      doc.role as any
    );
  }

  async save(user: User): Promise<User> {
    const doc = await UserModel.create({
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      phoneNumber: user.phoneNumber,
      password: user.password,
      role: user.role
    });
    
    return new User(
      doc.id, 
      doc.firstName, 
      doc.lastName,
      doc.email, 
      doc.phoneNumber,
      doc.password, 
      doc.role as any
    );
  }
}`,

  // 4. UPDATE USE CASE (APPLICATION)
  'src/application/use-cases/RegisterUser.ts': `import { User, UserRole } from '../../domain/entities/User';
import { IUserRepository } from '../../domain/interfaces/IUserRepository';
import { IPasswordHasher } from '../../domain/interfaces/IPasswordHasher';

export class RegisterUser {
  constructor(
    private userRepo: IUserRepository,
    private hasher: IPasswordHasher
  ) {}

  async execute(
    firstName: string, 
    lastName: string, 
    email: string, 
    phone: number, 
    pass: string, 
    confirmPass: string, 
    role: UserRole
  ) {
    // 1. Validate Business Rule: Passwords must match
    if (pass !== confirmPass) {
        throw new Error("Passwords do not match");
    }

    // 2. Validate Email Uniqueness
    const existing = await this.userRepo.findByEmail(email);
    if (existing) throw new Error('User already exists');

    // 3. Hash Password
    const hashed = await this.hasher.hash(pass);

    // 4. Create User
    const user = new User('', firstName, lastName, email, phone, hashed, role);
    return await this.userRepo.save(user);
  }
}`,

  // 5. UPDATE CONTROLLER (PRESENTATION)
  'src/presentation/controllers/AuthController.ts': `import { Request, Response } from 'express';
import { RegisterUser } from '../../application/use-cases/RegisterUser';
import { LoginUser } from '../../application/use-cases/LoginUser';

export class AuthController {
  constructor(private registerUseCase: RegisterUser, private loginUseCase: LoginUser) {}

  register = async (req: Request, res: Response) => {
    try {
      // 1. Destructure the raw JSON (snake_case)
      const { 
        first_name, 
        last_name, 
        email, 
        phone_number, 
        password, 
        confirm_password, 
        role 
      } = req.body;

      // 2. Pass to Use Case
      const user = await this.registerUseCase.execute(
        first_name, 
        last_name, 
        email, 
        phone_number, 
        password, 
        confirm_password, 
        role
      );

      res.json({ success: true, message: 'Registered successfully', userId: user.id });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  };

  login = async (req: Request, res: Response) => {
    try {
      const { email, password } = req.body;
      const result = await this.loginUseCase.execute(email, password);
      res.json({ success: true, ...result });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  };
}`
};

// WRITE FILES
Object.entries(files).forEach(([filePath, content]) => {
  const fullPath = path.join(rootDir, filePath);
  
  // Create directory if it doesn't exist (just in case)
  const dir = path.dirname(fullPath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  fs.writeFileSync(fullPath, content.trim());
  console.log(`✅ Updated: ${filePath}`);
});

console.log('\n🔄 Backend updated successfully!');