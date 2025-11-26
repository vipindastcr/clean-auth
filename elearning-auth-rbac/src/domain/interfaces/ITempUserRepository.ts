export interface ITempUserRepository {
  saveTempUser(data: any): Promise<void>;
  findByEmail(email: string): Promise<any | null>;
  deleteByEmail(email: string): Promise<void>;
}