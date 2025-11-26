import { User, UserRole } from '../../domain/entities/User';
import { IUserRepository } from '../../domain/interfaces/IUserRepository';
import { IPasswordHasher } from '../../domain/interfaces/IPasswordHasher';

export class RegisterUser {
  constructor(
    private userRepo: IUserRepository,
    private hasher: IPasswordHasher
  ) {}

  async execute(name: string, email: string, pass: string, role: UserRole) {
    const existing = await this.userRepo.findByEmail(email);
    if (existing) throw new Error('User already exists');

    const hashed = await this.hasher.hash(pass);
    // ID is empty initially, handled by DB
    const user = new User('', name, email, hashed, role);
    return await this.userRepo.save(user);
  }
}