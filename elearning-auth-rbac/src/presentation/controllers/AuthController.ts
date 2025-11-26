import { Request, Response } from 'express';
import { RegisterUser } from '../../application/use-cases/RegisterUser';
import { LoginUser } from '../../application/use-cases/LoginUser';

export class AuthController {
  constructor(private registerUseCase: RegisterUser, private loginUseCase: LoginUser) {}

  register = async (req: Request, res: Response) => {
    try {
      // 1. Destructure the raw JSON (snake_case)
      const { 
        first_name, 
        last_name, 
        email, 
        phone_number, 
        password, 
        confirm_password, 
        role 
      } = req.body;

      // 2. Pass to Use Case
      const user = await this.registerUseCase.execute(
        first_name, 
        last_name, 
        email, 
        phone_number, 
        password, 
        confirm_password, 
        role
      );

      res.json({ success: true, message: 'Registered successfully', userId: user.id });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  };

  login = async (req: Request, res: Response) => {
    try {
      const { email, password } = req.body;
      const result = await this.loginUseCase.execute(email, password);
      res.json({ success: true, ...result });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  };
}