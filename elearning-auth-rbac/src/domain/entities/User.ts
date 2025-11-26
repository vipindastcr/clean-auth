export type UserRole = 'admin' | 'tutor' | 'user';

export class User {
  constructor(
    public readonly id: string,
    public readonly firstName: string,
    public readonly lastName: string,
    public readonly email: string,
    public readonly phoneNumber: number,
    public readonly password: string,
    public readonly role: UserRole
  ) {}
}