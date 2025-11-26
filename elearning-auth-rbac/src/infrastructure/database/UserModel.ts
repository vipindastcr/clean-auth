import mongoose from 'mongoose';
const UserSchema = new mongoose.Schema({
  name: String,
  email: { type: String, unique: true, required: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['admin', 'tutor', 'user'], default: 'user' }
});
export const UserModel = mongoose.model('User', UserSchema);