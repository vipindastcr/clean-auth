import { Request, Response } from 'express';
import { InitiateRegistration } from '../../application/use-cases/InitiateRegistration';
import { VerifyRegistration } from '../../application/use-cases/VerifyRegistration';
import { LoginUser } from '../../application/use-cases/LoginUser';

export class AuthController {
  constructor(
    private initiateUseCase: InitiateRegistration,
    private verifyUseCase: VerifyRegistration,
    private loginUseCase: LoginUser
  ) {}

  initiateRegister = async (req: Request, res: Response) => {
    try {
      const { first_name, last_name, email, phone_number, password, confirm_password, role } = req.body;
      
      const result = await this.initiateUseCase.execute({
        firstName: first_name,
        lastName: last_name,
        email,
        phoneNumber: phone_number,
        password,
        confirm_password,
        role
      });
      
      res.json({ success: true, ...result });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  };

  verifyRegister = async (req: Request, res: Response) => {
    try {
      const { email, otp } = req.body;
      const result = await this.verifyUseCase.execute(email, otp);
      res.json({ success: true, message: 'User successfully created', userId: result.id });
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