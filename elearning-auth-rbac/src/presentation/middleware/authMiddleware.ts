import { Request, Response, NextFunction } from 'express';
import { JwtService } from '../../infrastructure/services/JwtService';

const jwtService = new JwtService();

// 1. Verify User is Logged In
export const verifyToken = (req: Request, res: Response, next: NextFunction) => {
  const header = req.headers.authorization;
  if (!header) return res.status(401).json({ error: 'No token' });
  
  try {
    const token = header.split(' ')[1];
    const decoded = jwtService.verify(token);
    (req as any).user = decoded; // Attach user to request
    next();
  } catch (e) {
    res.status(401).json({ error: 'Invalid token' });
  }
};

// 2. RBAC: Verify User has correct Role
export const authorize = (allowedRoles: string[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const user = (req as any).user;
    if (!user || !allowedRoles.includes(user.role)) {
      return res.status(403).json({ error: 'Access Denied: You do not have permission' });
    }
    next();
  };
};