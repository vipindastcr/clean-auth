import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';

// Infrastructure
import { MongoUserRepository } from './infrastructure/repositories/MongoUserRepository';
import { MongoTempUserRepository } from './infrastructure/repositories/MongoTempUserRepository';
import { BcryptHasher } from './infrastructure/services/BcryptHasher';
import { JwtService } from './infrastructure/services/JwtService';
import { NodemailerEmailService } from './infrastructure/services/NodemailerEmailService'; // CHANGED

// Application
import { InitiateRegistration } from './application/use-cases/InitiateRegistration';
import { VerifyRegistration } from './application/use-cases/VerifyRegistration';
import { LoginUser } from './application/use-cases/LoginUser';

// Presentation
import { AuthController } from './presentation/controllers/AuthController';
import { createAuthRoutes } from './presentation/routes/authRoutes';
import { createProtectedRoutes } from './presentation/routes/protectedRoutes';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(cors());
app.use(express.static('public'));

// --- DEPENDENCY INJECTION ---

const userRepo = new MongoUserRepository();
const tempUserRepo = new MongoTempUserRepository();
const hasher = new BcryptHasher();
const tokenService = new JwtService();
const emailService = new NodemailerEmailService(); // CHANGED: Swapped ConsoleService for Real Service

const initiateUC = new InitiateRegistration(userRepo, tempUserRepo, hasher, emailService);
const verifyUC = new VerifyRegistration(userRepo, tempUserRepo);
const loginUC = new LoginUser(userRepo, hasher, tokenService);

const authController = new AuthController(initiateUC, verifyUC, loginUC);

// --- ROUTES ---
app.use('/api', createAuthRoutes(authController));
app.use('/api', createProtectedRoutes());

mongoose.connect(process.env.MONGODB_URI as string)
  .then(() => {
    app.listen(PORT, () => console.log(`🚀 Server running on http://localhost:${PORT}`));
  })
  .catch(err => console.error('Database connection error:', err));