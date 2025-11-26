import { ITempUserRepository } from '../../domain/interfaces/ITempUserRepository';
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
}