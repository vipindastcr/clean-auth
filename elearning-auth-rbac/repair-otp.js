const fs = require('fs');
const path = require('path');

const rootDir = '.';

const files = {
  // ---------------------------------------------
  // 1. MISSING INTERFACES
  // ---------------------------------------------
  'src/domain/interfaces/ITempUserRepository.ts': `
export interface ITempUserRepository {
  saveTempUser(data: any): Promise<void>;
  findByEmail(email: string): Promise<any | null>;
  deleteByEmail(email: string): Promise<void>;
}`,

  'src/domain/interfaces/IEmailService.ts': `
export interface IEmailService {
  sendOtp(email: string, otp: string): Promise<void>;
}`,

  // ---------------------------------------------
  // 2. MISSING DATABASE MODEL & REPO
  // ---------------------------------------------
  'src/infrastructure/database/TempUserModel.ts': `import mongoose from 'mongoose';

const TempUserSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true },
  otp: { type: String, required: true },
  registrationData: { type: Object, required: true },
  createdAt: { type: Date, default: Date.now, expires: 600 } 
});

export const TempUserModel = mongoose.model('TempUser', TempUserSchema);`,

  'src/infrastructure/repositories/MongoTempUserRepository.ts': `import { ITempUserRepository } from '../../domain/interfaces/ITempUserRepository';
import { TempUserModel } from '../database/TempUserModel';

export class MongoTempUserRepository implements ITempUserRepository {
  async saveTempUser(data: any): Promise<void> {
    await TempUserModel.findOneAndDelete({ email: data.email });
    await TempUserModel.create(data);
  }

  async findByEmail(email: string): Promise<any | null> {
    return await TempUserModel.findOne({ email });
  }

  async deleteByEmail(email: string): Promise<void> {
    await TempUserModel.findOneAndDelete({ email });
  }
}`,

  // ---------------------------------------------
  // 3. MISSING USE CASES
  // ---------------------------------------------
  'src/application/use-cases/InitiateRegistration.ts': `import { IUserRepository } from '../../domain/interfaces/IUserRepository';
import { ITempUserRepository } from '../../domain/interfaces/ITempUserRepository';
import { IPasswordHasher } from '../../domain/interfaces/IPasswordHasher';
import { IEmailService } from '../../domain/interfaces/IEmailService';

export class InitiateRegistration {
  constructor(
    private userRepo: IUserRepository,
    private tempUserRepo: ITempUserRepository,
    private hasher: IPasswordHasher,
    private emailService: IEmailService
  ) {}

  async execute(data: any) {
    const { email, password, confirm_password } = data;

    if (password !== confirm_password) throw new Error("Passwords do not match");

    const existing = await this.userRepo.findByEmail(email);
    if (existing) throw new Error('User with this email already exists');

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const hashedPassword = await this.hasher.hash(password);

    await this.tempUserRepo.saveTempUser({
      email,
      otp,
      registrationData: { ...data, password: hashedPassword }
    });

    await this.emailService.sendOtp(email, otp);

    return { message: 'OTP sent to email. Please verify to complete registration.' };
  }
}`,

  'src/application/use-cases/VerifyRegistration.ts': `import { IUserRepository } from '../../domain/interfaces/IUserRepository';
import { ITempUserRepository } from '../../domain/interfaces/ITempUserRepository';
import { User } from '../../domain/entities/User';

export class VerifyRegistration {
  constructor(
    private userRepo: IUserRepository,
    private tempUserRepo: ITempUserRepository
  ) {}

  async execute(email: string, otp: string) {
    const tempUser = await this.tempUserRepo.findByEmail(email);
    if (!tempUser) throw new Error('OTP expired or invalid request');

    if (tempUser.otp !== otp) throw new Error('Invalid OTP');

    const { firstName, lastName, phoneNumber, password, role } = tempUser.registrationData;
    
    // Note: Password is already hashed
    const newUser = new User('', firstName, lastName, email, phoneNumber, password, role);

    const savedUser = await this.userRepo.save(newUser);
    await this.tempUserRepo.deleteByEmail(email);

    return { id: savedUser.id, email: savedUser.email };
  }
}`,

  // ---------------------------------------------
  // 4. UPDATE CONTROLLER (FIXES THE ARGUMENT ERROR)
  // ---------------------------------------------
  'src/presentation/controllers/AuthController.ts': `import { Request, Response } from 'express';
import { InitiateRegistration } from '../../application/use-cases/InitiateRegistration';
import { VerifyRegistration } from '../../application/use-cases/VerifyRegistration';
import { LoginUser } from '../../application/use-cases/LoginUser';

export class AuthController {
  constructor(
    private initiateUseCase: InitiateRegistration,
    private verifyUseCase: VerifyRegistration,
    private loginUseCase: LoginUser
  ) {}

  initiateRegister = async (req: Request, res: Response) => {
    try {
      const { first_name, last_name, email, phone_number, password, confirm_password, role } = req.body;
      
      const result = await this.initiateUseCase.execute({
        firstName: first_name,
        lastName: last_name,
        email,
        phoneNumber: phone_number,
        password,
        confirm_password,
        role
      });
      
      res.json({ success: true, ...result });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  };

  verifyRegister = async (req: Request, res: Response) => {
    try {
      const { email, otp } = req.body;
      const result = await this.verifyUseCase.execute(email, otp);
      res.json({ success: true, message: 'User successfully created', userId: result.id });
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
}`,

  // ---------------------------------------------
  // 5. UPDATE ROUTES
  // ---------------------------------------------
  'src/presentation/routes/authRoutes.ts': `import { Router } from 'express';
import { AuthController } from '../controllers/AuthController';

export const createAuthRoutes = (controller: AuthController) => {
  const router = Router();

  router.post('/register/initiate', controller.initiateRegister);
  router.post('/register/verify', controller.verifyRegister);
  router.post('/login', controller.login);

  return router;
};`
};

// WRITE FILES
Object.entries(files).forEach(([filePath, content]) => {
  const fullPath = path.join(rootDir, filePath);
  const dir = path.dirname(fullPath);
  
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  
  fs.writeFileSync(fullPath, content.trim());
  console.log(`✅ Repaired: ${filePath}`);
});

console.log('\n✨ All OTP files restored and Controller updated.');
console.log('👉 Try running "npm run dev" again.');