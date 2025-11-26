import { IUserRepository } from '../../domain/interfaces/IUserRepository';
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
}