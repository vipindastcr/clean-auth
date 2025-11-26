import { Router } from 'express';
import { AuthController } from '../controllers/AuthController';

// We export a function so we can inject the Controller (Dependency Injection)
export const createAuthRoutes = (controller: AuthController) => {
  const router = Router();

  router.post('/register', controller.register);
  router.post('/login', controller.login);

  return router;
};