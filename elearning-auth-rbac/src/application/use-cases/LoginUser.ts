import { IUserRepository } from '../../domain/interfaces/IUserRepository';
import { IPasswordHasher } from '../../domain/interfaces/IPasswordHasher';
import { ITokenService } from '../../domain/interfaces/ITokenService';

export class LoginUser {
  constructor(
    private userRepo: IUserRepository,
    private hasher: IPasswordHasher,
    private tokenService: ITokenService
  ) {}

  async execute(email: string, pass: string) {
    const user = await this.userRepo.findByEmail(email);
    if (!user) throw new Error('Invalid credentials');

    const isValid = await this.hasher.compare(pass, user.password);
    if (!isValid) throw new Error('Invalid credentials');

    const token = this.tokenService.generate({ id: user.id, role: user.role });
    
    // FIX: We now return firstName and lastName instead of "name"
    return { 
        token, 
        user: { 
            id: user.id, 
            firstName: user.firstName,
            lastName: user.lastName,
            email: user.email,
            role: user.role 
        } 
    };
  }
}