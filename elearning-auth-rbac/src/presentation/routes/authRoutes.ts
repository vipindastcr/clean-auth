import { Router } from 'express';
import { AuthController } from '../controllers/AuthController';

export const createAuthRoutes = (controller: AuthController) => {
  const router = Router();

  router.post('/register/initiate', controller.initiateRegister);
  router.post('/register/verify', controller.verifyRegister);
  router.post('/login', controller.login);

  return router;
};