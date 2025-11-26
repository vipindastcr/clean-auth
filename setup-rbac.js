const fs = require('fs');
const path = require('path');

const rootDir = 'elearning-auth-rbac';

const files = {
  // 1. CONFIGURATION
  'package.json': `{
  "name": "elearning-auth",
  "version": "1.0.0",
  "scripts": {
    "dev": "nodemon --exec ts-node src/server.ts"
  },
  "dependencies": {
    "express": "^4.18.2",
    "mongoose": "^8.0.0",
    "bcryptjs": "^2.4.3",
    "jsonwebtoken": "^9.0.2",
    "dotenv": "^16.3.1",
    "cors": "^2.8.5"
  },
  "devDependencies": {
    "typescript": "^5.2.2",
    "@types/express": "^4.17.20",
    "@types/node": "^20.8.0",
    "@types/bcryptjs": "^2.4.4",
    "@types/jsonwebtoken": "^9.0.4",
    "@types/cors": "^2.8.14",
    "ts-node": "^10.9.1",
    "nodemon": "^3.0.1"
  }
}`,
  'tsconfig.json': `{
  "compilerOptions": {
    "target": "ES2020",
    "module": "commonjs",
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true
  }
}`,
  '.env': `PORT=3000
MONGODB_URI=mongodb://localhost:27017/elearning-db
JWT_SECRET=learn_secret_key_123`,

  // 2. DOMAIN LAYER
  'src/domain/entities/User.ts': `
export type UserRole = 'admin' | 'tutor' | 'user';

export class User {
  constructor(
    public readonly id: string,
    public readonly name: string,
    public readonly email: string,
    public readonly password: string,
    public readonly role: UserRole
  ) {}
}`,
  'src/domain/interfaces/IUserRepository.ts': `import { User } from '../entities/User';
export interface IUserRepository {
  findByEmail(email: string): Promise<User | null>;
  save(user: User): Promise<User>;
}`,
  'src/domain/interfaces/IPasswordHasher.ts': `export interface IPasswordHasher {
  hash(password: string): Promise<string>;
  compare(plain: string, hashed: string): Promise<boolean>;
}`,
  'src/domain/interfaces/ITokenService.ts': `export interface ITokenService {
  generate(payload: object): string;
  verify(token: string): any;
}`,

  // 3. APPLICATION LAYER
  'src/application/use-cases/RegisterUser.ts': `import { User, UserRole } from '../../domain/entities/User';
import { IUserRepository } from '../../domain/interfaces/IUserRepository';
import { IPasswordHasher } from '../../domain/interfaces/IPasswordHasher';

export class RegisterUser {
  constructor(
    private userRepo: IUserRepository,
    private hasher: IPasswordHasher
  ) {}

  async execute(name: string, email: string, pass: string, role: UserRole) {
    const existing = await this.userRepo.findByEmail(email);
    if (existing) throw new Error('User already exists');

    const hashed = await this.hasher.hash(pass);
    // ID is empty initially, handled by DB
    const user = new User('', name, email, hashed, role);
    return await this.userRepo.save(user);
  }
}`,
  'src/application/use-cases/LoginUser.ts': `import { IUserRepository } from '../../domain/interfaces/IUserRepository';
import { IPasswordHasher } from '../../domain/interfaces/IPasswordHasher';
import { ITokenService } from '../../domain/interfaces/ITokenService';

export class LoginUser {
  constructor(
    private userRepo: IUserRepository,
    private hasher: IPasswordHasher,
    private tokenService: ITokenService
  ) {}

  async execute(email: string, pass: string) {
    const user = await this.userRepo.findByEmail(email);
    if (!user) throw new Error('Invalid credentials');

    const isValid = await this.hasher.compare(pass, user.password);
    if (!isValid) throw new Error('Invalid credentials');

    const token = this.tokenService.generate({ id: user.id, role: user.role });
    return { token, user: { id: user.id, name: user.name, role: user.role } };
  }
}`,

  // 4. INFRASTRUCTURE LAYER
  'src/infrastructure/database/UserModel.ts': `import mongoose from 'mongoose';
const UserSchema = new mongoose.Schema({
  name: String,
  email: { type: String, unique: true, required: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['admin', 'tutor', 'user'], default: 'user' }
});
export const UserModel = mongoose.model('User', UserSchema);`,

  'src/infrastructure/repositories/MongoUserRepository.ts': `import { IUserRepository } from '../../domain/interfaces/IUserRepository';
import { User } from '../../domain/entities/User';
import { UserModel } from '../database/UserModel';

export class MongoUserRepository implements IUserRepository {
  async findByEmail(email: string): Promise<User | null> {
    const doc = await UserModel.findOne({ email });
    if (!doc) return null;
    return new User(doc.id, doc.name, doc.email, doc.password, doc.role as any);
  }
  async save(user: User): Promise<User> {
    const doc = await UserModel.create({
      name: user.name,
      email: user.email,
      password: user.password,
      role: user.role
    });
    return new User(doc.id, doc.name, doc.email, doc.password, doc.role as any);
  }
}`,
  'src/infrastructure/services/BcryptHasher.ts': `import bcrypt from 'bcryptjs';
import { IPasswordHasher } from '../../domain/interfaces/IPasswordHasher';
export class BcryptHasher implements IPasswordHasher {
  async hash(password: string) { return bcrypt.hash(password, 10); }
  async compare(plain: string, hashed: string) { return bcrypt.compare(plain, hashed); }
}`,
  'src/infrastructure/services/JwtService.ts': `import jwt from 'jsonwebtoken';
import { ITokenService } from '../../domain/interfaces/ITokenService';
export class JwtService implements ITokenService {
  generate(payload: object) { return jwt.sign(payload, process.env.JWT_SECRET || 'secret', { expiresIn: '1h' }); }
  verify(token: string) { return jwt.verify(token, process.env.JWT_SECRET || 'secret'); }
}`,

  // 5. PRESENTATION LAYER
  'src/presentation/middleware/authMiddleware.ts': `import { Request, Response, NextFunction } from 'express';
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
};`,

  'src/presentation/controllers/AuthController.ts': `import { Request, Response } from 'express';
import { RegisterUser } from '../../application/use-cases/RegisterUser';
import { LoginUser } from '../../application/use-cases/LoginUser';

export class AuthController {
  constructor(private registerUseCase: RegisterUser, private loginUseCase: LoginUser) {}

  register = async (req: Request, res: Response) => {
    try {
      const { name, email, password, role } = req.body;
      const user = await this.registerUseCase.execute(name, email, password, role);
      res.json({ success: true, message: 'Registered', userId: user.id });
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
}`,

  'src/server.ts': `import express from 'express';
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
  .catch(err => console.error(err));`,

  // 6. MINIMAL FRONTEND
  'public/index.html': `<!DOCTYPE html>
<html>
<head><title>E-Learning Auth</title>
<style>
  body { font-family: sans-serif; padding: 20px; max-width: 600px; margin: 0 auto; }
  .box { border: 1px solid #ccc; padding: 20px; margin-bottom: 20px; border-radius: 8px; }
  input, select { display: block; width: 100%; margin: 10px 0; padding: 8px; }
  button { padding: 10px 20px; cursor: pointer; background: #007bff; color: white; border: none; }
  .response { background: #f0f0f0; padding: 10px; margin-top: 10px; white-space: pre-wrap; }
</style>
</head>
<body>
  <h1>E-Learning Platform</h1>

  <div class="box">
    <h3>1. Register</h3>
    <input id="r-name" placeholder="Name">
    <input id="r-email" placeholder="Email">
    <input id="r-pass" type="password" placeholder="Password">
    <select id="r-role">
      <option value="user">Student (User)</option>
      <option value="tutor">Tutor</option>
      <option value="admin">Admin</option>
    </select>
    <button onclick="register()">Register</button>
    <div id="r-res" class="response"></div>
  </div>

  <div class="box">
    <h3>2. Login</h3>
    <input id="l-email" placeholder="Email">
    <input id="l-pass" type="password" placeholder="Password">
    <button onclick="login()">Login & Save Token</button>
    <div id="l-res" class="response"></div>
  </div>

  <div class="box">
    <h3>3. Test Roles (Click to test access)</h3>
    <button style="background:red" onclick="testAccess('admin-dashboard')">Access Admin Dashboard</button>
    <br><br>
    <button style="background:orange" onclick="testAccess('tutor-dashboard')">Access Tutor Dashboard</button>
    <br><br>
    <button style="background:green" onclick="testAccess('my-courses')">Access Student Courses</button>
    <div id="t-res" class="response"></div>
  </div>

  <script>
    let token = '';

    async function register() {
      const res = await fetch('/api/register', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          name: document.getElementById('r-name').value,
          email: document.getElementById('r-email').value,
          password: document.getElementById('r-pass').value,
          role: document.getElementById('r-role').value
        })
      });
      document.getElementById('r-res').innerText = JSON.stringify(await res.json(), null, 2);
    }

    async function login() {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          email: document.getElementById('l-email').value,
          password: document.getElementById('l-pass').value
        })
      });
      const data = await res.json();
      if(data.token) token = data.token;
      document.getElementById('l-res').innerText = JSON.stringify(data, null, 2);
    }

    async function testAccess(endpoint) {
      if(!token) return alert('Login first!');
      const res = await fetch('/api/' + endpoint, {
        headers: { 'Authorization': 'Bearer ' + token }
      });
      document.getElementById('t-res').innerText = JSON.stringify(await res.json(), null, 2);
    }
  </script>
</body>
</html>`
};

if (!fs.existsSync(rootDir)) fs.mkdirSync(rootDir);
Object.entries(files).forEach(([f, content]) => {
  const p = path.join(rootDir, f);
  if (!fs.existsSync(path.dirname(p))) fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, content.trim());
  console.log('Created:', f);
});
console.log('Done! cd elearning-auth-rbac -> npm install -> npm run dev');