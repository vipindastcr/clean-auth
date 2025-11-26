import nodemailer from 'nodemailer';
import { IEmailService } from '../../domain/interfaces/IEmailService';

export class NodemailerEmailService implements IEmailService {
  private transporter: nodemailer.Transporter;

  constructor() {
    console.log('📧 [DEBUG] Initializing Nodemailer with Host:', process.env.SMTP_HOST);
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
    console.log(`📧 [DEBUG] Sending email to ${email} via Mailtrap...`);
    const mailOptions = {
      from: '"Study Stream" <no-reply@studystream.com>',
      to: email,
      subject: 'Your OTP Code',
      html: `<h1>Your OTP is: ${otp}</h1>`
    };

    try {
      const info = await this.transporter.sendMail(mailOptions);
      console.log('✅ [DEBUG] Mail sent response:', info.response);
    } catch (error) {
      console.error('❌ [DEBUG] Nodemailer Error:', error);
      throw new Error('Email sending failed: ' + (error as any).message);
    }
  }
}