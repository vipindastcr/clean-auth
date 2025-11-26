import mongoose from 'mongoose';

const UserSchema = new mongoose.Schema({
  firstName: { type: String, required: true },
  lastName: { type: String, required: true },
  email: { type: String, unique: true, required: true },
  phoneNumber: { type: Number, required: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['admin', 'tutor', 'user'], default: 'user' }
});

export const UserModel = mongoose.model('User', UserSchema);