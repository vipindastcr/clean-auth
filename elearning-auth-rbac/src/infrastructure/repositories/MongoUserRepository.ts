import { IUserRepository } from '../../domain/interfaces/IUserRepository';
import { User } from '../../domain/entities/User';
import { UserModel } from '../database/UserModel';

export class MongoUserRepository implements IUserRepository {
  async findByEmail(email: string): Promise<User | null> {
    const doc = await UserModel.findOne({ email });
    if (!doc) return null;
    
    // FIX IS HERE: added "|| ''" to name
    return new User(
        doc.id, 
        doc.name || '', 
        doc.email, 
        doc.password, 
        doc.role as any
    );
  }

  async save(user: User): Promise<User> {
    const doc = await UserModel.create({
      name: user.name,
      email: user.email,
      password: user.password,
      role: user.role
    });
    
    // FIX IS HERE: added "|| ''" to name
    return new User(
        doc.id, 
        doc.name || '', 
        doc.email, 
        doc.password, 
        doc.role as any
    );
  }
}