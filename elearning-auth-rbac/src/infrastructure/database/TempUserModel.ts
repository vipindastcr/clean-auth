import mongoose from 'mongoose';

const TempUserSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true },
  otp: { type: String, required: true },
  registrationData: { type: Object, required: true },
  createdAt: { type: Date, default: Date.now, expires: 600 } 
});

export const TempUserModel = mongoose.model('TempUser', TempUserSchema);