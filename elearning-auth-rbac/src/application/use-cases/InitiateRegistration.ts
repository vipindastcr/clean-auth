import { IUserRepository } from '../../domain/interfaces/IUserRepository';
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
    console.log('➡️ [DEBUG] Step 1: InitiateRegistration execution started');
    
    const { email, password, confirm_password } = data;

    if (password !== confirm_password) {
        console.log('❌ [DEBUG] Passwords do not match');
        throw new Error("Passwords do not match");
    }

    console.log('➡️ [DEBUG] Step 2: Checking if user exists in Main DB...');
    const existing = await this.userRepo.findByEmail(email);
    if (existing) {
        console.log('❌ [DEBUG] User already exists in Main DB');
        throw new Error('User with this email already exists');
    }

    console.log('➡️ [DEBUG] Step 3: Generating OTP...');
    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    console.log('➡️ [DEBUG] Step 4: Hashing password...');
    const hashedPassword = await this.hasher.hash(password);

    console.log('➡️ [DEBUG] Step 5: Saving to Temp DB...');
    try {
        await this.tempUserRepo.saveTempUser({
          email,
          otp,
          registrationData: { ...data, password: hashedPassword }
        });
        console.log('✅ [DEBUG] Saved to Temp DB');
    } catch (err) {
        console.log('❌ [DEBUG] Failed to save to Temp DB:', err);
        throw err;
    }

    console.log('➡️ [DEBUG] Step 6: Attempting to send Email...');
    try {
        await this.emailService.sendOtp(email, otp);
        console.log('✅ [DEBUG] Email service finished');
    } catch (err) {
        console.log('❌ [DEBUG] Email service FAILED:', err);
        throw err;
    }

    return { message: 'OTP sent to email. Please verify to complete registration.' };
  }
}