import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import { MongoUserRepository } from './infrastructure/repositories/MongoUserRepository';
import { BcryptHasher } from './infrastructure/services/BcryptHasher';
import { JwtService } from './infrastructure/services/JwtService';
import { RegisterUser } from './application/use-cases/RegisterUser';
import { LoginUser } from './application/use-cases/LoginUser';
import { AuthController } from './presentation/controllers/AuthController';
import { verifyToken, authorize } from './presentation/middleware/authMiddleware';

dotenv.config();
const app = express();
app.use(express.json());
app.use(cors());
app.use(express.static('public')); // Serve frontend

// Dependency Injection Setup
const userRepo = new MongoUserRepository();
const hasher = new BcryptHasher();
const tokenService = new JwtService();

const registerUC = new RegisterUser(userRepo, hasher);
const loginUC = new LoginUser(userRepo, hasher, tokenService);
const controller = new AuthController(registerUC, loginUC);

// Auth Routes
app.post('/api/register', controller.register);
app.post('/api/login', controller.login);

// PROTECTED ROUTES (RBAC Testing)
// 1. Admin Only
app.get('/api/admin-dashboard', verifyToken, authorize(['admin']), (req, res) => {
  res.json({ message: 'Welcome Admin! You have full access.' });
});

// 2. Tutor Only
app.get('/api/tutor-dashboard', verifyToken, authorize(['tutor', 'admin']), (req, res) => {
  res.json({ message: 'Welcome Tutor! You can manage courses.' });
});

// 3. User (Student)
app.get('/api/my-courses', verifyToken, authorize(['user', 'tutor', 'admin']), (req, res) => {
  res.json({ message: 'Here are your enrolled courses.' });
});

mongoose.connect(process.env.MONGODB_URI as string)
  .then(() => {
    app.listen(3000, () => console.log('Server running on http://localhost:3000'));
  })
  .catch(err => console.error(err));