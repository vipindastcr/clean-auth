import { IUserRepository } from '../../domain/interfaces/IUserRepository';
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
}