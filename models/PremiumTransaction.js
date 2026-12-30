const mongoose = require('mongoose');

const premiumTransactionSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  plan: {
    type: String,
    enum: ['Bulanan', 'Tahunan'],
    required: true
  },
  amount: { type: Number, required: true },
  paymentMethod: {
    type: String,
    enum: ['QRIS SkillMart', 'Virtual Account Bank', 'E-Wallet SkillPay'],
    default: 'QRIS SkillMart'
  },
  paidAt: { type: Date, default: Date.now },
  expiresAt: { type: Date, required: true }
}, { timestamps: true });

module.exports = mongoose.model('PremiumTransaction', premiumTransactionSchema);
