import jwt from 'jsonwebtoken';
import { ITokenService } from '../../domain/interfaces/ITokenService';
export class JwtService implements ITokenService {
  generate(payload: object) { return jwt.sign(payload, process.env.JWT_SECRET || 'secret', { expiresIn: '1h' }); }
  verify(token: string) { return jwt.verify(token, process.env.JWT_SECRET || 'secret'); }
}