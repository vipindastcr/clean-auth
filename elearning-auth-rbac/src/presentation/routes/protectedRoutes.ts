import { Router, Request, Response } from 'express';
import { verifyToken, authorize } from '../middleware/authMiddleware';

export const createProtectedRoutes = () => {
  const router = Router();

  // 1. Admin Only
  router.get('/admin-dashboard', verifyToken, authorize(['admin']), (req: Request, res: Response) => {
    res.json({ message: 'Welcome Admin! You have full access.' });
  });

  // 2. Tutor Only
  router.get('/tutor-dashboard', verifyToken, authorize(['tutor', 'admin']), (req: Request, res: Response) => {
    res.json({ message: 'Welcome Tutor! You can manage courses.' });
  });

  // 3. User (Student)
  router.get('/my-courses', verifyToken, authorize(['user', 'tutor', 'admin']), (req: Request, res: Response) => {
    res.json({ message: 'Here are your enrolled courses.' });
  });

  return router;
};