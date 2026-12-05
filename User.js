const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { 
    type: String, 
    enum: ['pelanggan', 'penyedia', 'admin'], 
    default: 'pelanggan' 
  },
  bio: { type: String, default: '' },
  contact: { type: String, default: '' },
  portfolio: [{ type: String }],
  // Fitur 3 Revisi Dosen: Akun Premium (Monetisasi SkillMart)
  isPremium: { type: Boolean, default: false },
  premiumPlan: {
    type: String,
    enum: ['Free', 'Bulanan', 'Tahunan'],
    default: 'Free'
  },
  premiumPrice: { type: Number, default: 0 },
  premiumUntil: { type: Date, default: null }
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);
