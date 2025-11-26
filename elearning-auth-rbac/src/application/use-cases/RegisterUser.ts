import { User, UserRole } from '../../domain/entities/User';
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
}