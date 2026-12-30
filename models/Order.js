const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
  customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  service: { type: mongoose.Schema.Types.ObjectId, ref: 'Service', required: true },
  provider: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  requirementDescription: { type: String, required: true },
  scheduledDate: { type: Date, required: true },
  status: {
    type: String,
    enum: ['Menunggu Konfirmasi', 'Diterima', 'Sedang Dikerjakan', 'Selesai', 'Dibatalkan'],
    default: 'Menunggu Konfirmasi'
  },
  // Fitur 2 Revisi Dosen: Pembayaran Lewat SkillMart & Pendapatan Platform (Platform Fee)
  servicePrice: { type: Number, default: 0 },
  platformFeeRate: { type: Number, default: 10 }, // 10% untuk reguler, 5% untuk Akun Premium
  platformFee: { type: Number, default: 0 },      // Penghasilan SkillMart dari transaksi
  totalAmount: { type: Number, default: 0 },      // Total dibayar pelanggan ke SkillMart
  providerEarnings: { type: Number, default: 0 }, // Dana bersih yang diteruskan ke penyedia jasa
  paymentMethod: {
    type: String,
    enum: ['QRIS SkillMart', 'Virtual Account Bank', 'E-Wallet SkillPay'],
    default: 'QRIS SkillMart'
  },
  paymentStatus: {
    type: String,
    enum: ['Belum Dibayar', 'Lunas (Escrow SkillMart)', 'Dikembalikan (Refund)'],
    default: 'Belum Dibayar'
  },
  paidAt: { type: Date, default: null }
}, { timestamps: true });

module.exports = mongoose.model('Order', orderSchema);
