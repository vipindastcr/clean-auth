import bcrypt from 'bcryptjs';
import { IPasswordHasher } from '../../domain/interfaces/IPasswordHasher';
export class BcryptHasher implements IPasswordHasher {
  async hash(password: string) { return bcrypt.hash(password, 10); }
  async compare(plain: string, hashed: string) { return bcrypt.compare(plain, hashed); }
}