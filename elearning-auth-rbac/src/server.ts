import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';

// Infrastructure
import { MongoUserRepository } from './infrastructure/repositories/MongoUserRepository';
import { BcryptHasher } from './infrastructure/services/BcryptHasher';
import { JwtService } from './infrastructure/services/JwtService';

// Application
import { RegisterUser } from './application/use-cases/RegisterUser';
import { LoginUser } from './application/use-cases/LoginUser';

// Presentation
import { AuthController } from './presentation/controllers/AuthController';
import { createAuthRoutes } from './presentation/routes/authRoutes';
import { createProtectedRoutes } from './presentation/routes/protectedRoutes';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(cors());
app.use(express.static('public'));

// --- DEPENDENCY INJECTION (WIRING) ---
// 1. Infrastructure
const userRepo = new MongoUserRepository();
const hasher = new BcryptHasher();
const tokenService = new JwtService();

// 2. Application (Use Cases)
const registerUC = new RegisterUser(userRepo, hasher);
const loginUC = new LoginUser(userRepo, hasher, tokenService);

// 3. Presentation (Controllers)
const authController = new AuthController(registerUC, loginUC);

// --- ROUTES ---
// We pass the controller instance into the route factory
app.use('/api', createAuthRoutes(authController));
app.use('/api', createProtectedRoutes());

// --- DATABASE & SERVER START ---
mongoose.connect(process.env.MONGODB_URI as string)
  .then(() => {
    app.listen(PORT, () => console.log(`🚀 Server running on http://localhost:${PORT}`));
  })
  .catch(err => console.error('Database connection error:', err));