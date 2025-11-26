const fs = require('fs');
const path = require('path');

const rootDir = '.';

const files = {
  // 1. CREATE THE REAL EMAIL SERVICE
  'src/infrastructure/services/NodemailerEmailService.ts': `import nodemailer from 'nodemailer';
import { IEmailService } from '../../domain/interfaces/IEmailService';

export class NodemailerEmailService implements IEmailService {
  private transporter: nodemailer.Transporter;

  constructor() {
    // We pull credentials from .env
    this.transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT),
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      }
    });
  }

  async sendOtp(email: string, otp: string): Promise<void> {
    const mailOptions = {
      from: '"E-Learning Platform" <no-reply@elearning.com>',
      to: email,
      subject: 'Your Registration OTP',
      html: \`
        <div style="font-family: Arial, sans-serif; padding: 20px;">
          <h2>Welcome to Study Stream!</h2>
          <p>Please use the following One-Time Password to complete your registration:</p>
          <h1 style="color: #4CAF50; letter-spacing: 5px;">\${otp}</h1>
          <p>This code will expire in 10 minutes.</p>
        </div>
      \`
    };

    try {
      await this.transporter.sendMail(mailOptions);
      console.log(\`✅ Email sent successfully to \${email}\`);
    } catch (error) {
      console.error('❌ Error sending email:', error);
      throw new Error('Email sending failed');
    }
  }
}`,

  // 2. UPDATE SERVER TO USE NODEMAILER
  'src/server.ts': `import express from 'express';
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
    app.listen(PORT, () => console.log(\`🚀 Server running on http://localhost:\${PORT}\`));
  })
  .catch(err => console.error('Database connection error:', err));`
};

// WRITE FILES
Object.entries(files).forEach(([filePath, content]) => {
  const fullPath = path.join(rootDir, filePath);
  const dir = path.dirname(fullPath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(fullPath, content.trim());
  console.log(`✅ Created/Updated: ${filePath}`);
});

// APPEND TO .ENV IF MISSING
const envPath = path.join(rootDir, '.env');
const envContent = `
# MAILTRAP SETTINGS
SMTP_HOST=sandbox.smtp.mailtrap.io
SMTP_PORT=2525
SMTP_USER=REPLACE_WITH_YOUR_MAILTRAP_USER
SMTP_PASS=REPLACE_WITH_YOUR_MAILTRAP_PASS
`;

if (fs.existsSync(envPath)) {
  const currentEnv = fs.readFileSync(envPath, 'utf-8');
  if (!currentEnv.includes('SMTP_HOST')) {
    fs.appendFileSync(envPath, envContent);
    console.log('✅ Added Mailtrap settings to .env');
  } else {
    console.log('ℹ️ Mailtrap settings already exist in .env');
  }
} else {
  fs.writeFileSync(envPath, envContent);
  console.log('✅ Created .env with Mailtrap settings');
}

console.log('\n📧 Nodemailer Setup Complete! Now go to Mailtrap to get your credentials.');