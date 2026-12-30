const express = require('express');
const mongoose = require('mongoose');
const Order = require('../models/Order');
const Service = require('../models/Service');
const User = require('../models/User');
const PremiumTransaction = require('../models/PremiumTransaction');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

const VALID_STATUSES = [
  'Menunggu Konfirmasi',
  'Diterima',
  'Sedang Dikerjakan',
  'Selesai',
  'Dibatalkan'
];

// Peta transisi status yang sah agar alur pesanan tidak meloncat mundur
const ALLOWED_TRANSITIONS = {
  'Menunggu Konfirmasi': ['Diterima', 'Dibatalkan'],
  'Diterima': ['Sedang Dikerjakan', 'Dibatalkan'],
  'Sedang Dikerjakan': ['Selesai', 'Dibatalkan'],
  'Selesai': [],
  'Dibatalkan': []
};

// GET /api/orders/revenue/summary (Khusus Admin — Laporan Penghasilan Platform SkillMart)
router.get('/revenue/summary', protect, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        message: 'Akses ditolak. Ringkasan pendapatan platform hanya dapat diakses oleh Admin.'
      });
    }

    const paidOrders = await Order.find({
      paymentStatus: 'Lunas (Escrow SkillMart)',
      status: { $ne: 'Dibatalkan' }
    });
    const premiumUsers = await User.find({ isPremium: true });
    const premiumTx = await PremiumTransaction.find();

    const totalFeeRevenue = paidOrders.reduce((acc, o) => acc + (o.platformFee || 0), 0);
    const totalTransactionVolume = paidOrders.reduce((acc, o) => acc + (o.totalAmount || 0), 0);

    // Gunakan akumulasi riwayat PremiumTransaction jika tersedia, fallback ke User.premiumPrice untuk data lama
    const totalPremiumRevenue =
      premiumTx.length > 0
        ? premiumTx.reduce((acc, tx) => acc + (tx.amount || 0), 0)
        : premiumUsers.reduce((acc, u) => acc + (u.premiumPrice || 0), 0);

    res.json({
      totalPaidOrders: paidOrders.length,
      totalTransactionVolume,
      totalFeeRevenue,
      totalPremiumUsers: premiumUsers.length,
      totalPremiumTransactions: premiumTx.length,
      totalPremiumRevenue,
      totalSkillMartIncome: totalFeeRevenue + totalPremiumRevenue
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/orders (Diproteksi JWT — hanya menampilkan pesanan milik pengguna terkait)
router.get('/', protect, async (req, res) => {
  try {
    const filter =
      req.user.role === 'admin'
        ? {}
        : { $or: [{ customer: req.user._id }, { provider: req.user._id }] };

    const orders = await Order.find(filter)
      .populate('service', 'title price estimatedDays')
      .populate('customer', 'name email isPremium')
      .populate('provider', 'name email isPremium')
      .sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST /api/orders (Diproteksi JWT)
router.post('/', protect, async (req, res) => {
  try {
    const targetServiceId = req.body.serviceId || req.body.service;
    const { requirementDescription, scheduledDate, paymentMethod } = req.body;

    if (!targetServiceId || !requirementDescription || !scheduledDate) {
      return res.status(400).json({
        message: 'Field serviceId, requirementDescription, dan scheduledDate wajib diisi'
      });
    }

    if (!mongoose.Types.ObjectId.isValid(targetServiceId)) {
      return res.status(400).json({ message: 'ID jasa (serviceId) tidak valid' });
    }

    const service = await Service.findById(targetServiceId).populate('provider', 'name email isPremium');
    if (!service) return res.status(404).json({ message: 'Jasa tidak ditemukan' });

    // Pencegahan self-booking berdasarkan ID, email, dan peran akun (tanpa cek substring nama agar tidak false positive)
    const providerIdStr = service.provider?._id
      ? service.provider._id.toString()
      : service.provider.toString();

    const isSameId = providerIdStr === req.user._id.toString();
    const isSameEmail =
      service.provider?.email &&
      req.user?.email &&
      service.provider.email.trim().toLowerCase() === req.user.email.trim().toLowerCase();
    const isProviderAccount = req.user?.role === 'penyedia';

    if (isSameId || isSameEmail || isProviderAccount) {
      return res.status(400).json({
        message: 'Penyedia jasa tidak dapat menggunakan atau memesan layanan jasanya sendiri! Silakan gunakan akun Pelanggan lain.'
      });
    }

    // Perhitungan Biaya Layanan Platform SkillMart (10% Reguler, 5% jika Penyedia Seller PRO atau Pelanggan Member VIP PRO)
    const isProviderPremium = Boolean(service.provider?.isPremium);
    const isCustomerPremium = Boolean(req.user?.isPremium);
    const basePrice = Number(service.price || 0);
    const feeRate = isProviderPremium || isCustomerPremium ? 5 : 10;
    const platformFee = Math.round((basePrice * feeRate) / 100);
    const totalAmount = basePrice + platformFee;
    const providerEarnings = basePrice;

    const order = await Order.create({
      customer: req.user._id,
      service: service._id,
      provider: providerIdStr,
      requirementDescription,
      scheduledDate,
      status: 'Menunggu Konfirmasi',
      servicePrice: basePrice,
      platformFeeRate: feeRate,
      platformFee,
      totalAmount,
      providerEarnings,
      paymentMethod: paymentMethod || 'QRIS SkillMart',
      paymentStatus: req.body.payNow ? 'Lunas (Escrow SkillMart)' : 'Belum Dibayar',
      paidAt: req.body.payNow ? new Date() : null
    });

    res.status(201).json(order);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// PUT /api/orders/:id/pay (Diproteksi JWT — Pembayaran Pelanggan ke Escrow SkillMart)
router.put('/:id/pay', protect, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'ID pesanan tidak valid' });
    }

    const order = await Order.findById(req.params.id).populate('service', 'title price');
    if (!order) return res.status(404).json({ message: 'Pesanan tidak ditemukan' });

    if (order.customer.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Hanya pelanggan pemesan yang dapat membayar pesanan ini' });
    }

    if (order.status === 'Dibatalkan') {
      return res.status(400).json({ message: 'Pesanan yang telah dibatalkan tidak dapat dibayar.' });
    }

    if (order.paymentStatus === 'Lunas (Escrow SkillMart)') {
      return res.status(400).json({ message: 'Pesanan ini sudah lunas dibayar' });
    }

    if (!order.totalAmount) {
      const basePrice = Number(order.service?.price || 0);
      order.servicePrice = basePrice;
      order.platformFeeRate = 10;
      order.platformFee = Math.round(basePrice * 0.1);
      order.totalAmount = basePrice + order.platformFee;
      order.providerEarnings = basePrice;
    }

    order.paymentMethod = req.body.paymentMethod || order.paymentMethod || 'QRIS SkillMart';
    order.paymentStatus = 'Lunas (Escrow SkillMart)';
    order.paidAt = new Date();

    await order.save();

    res.json({
      message: `Pembayaran sebesar Rp${order.totalAmount.toLocaleString('id-ID')} via ${order.paymentMethod} berhasil! (Termasuk biaya platform SkillMart Rp${order.platformFee.toLocaleString('id-ID')})`,
      order
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// PUT /api/orders/:id (Diproteksi JWT — Update status HANYA oleh Penyedia pemilik pesanan / Admin)
router.put('/:id', protect, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'ID pesanan tidak valid' });
    }

    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Pesanan tidak ditemukan' });

    const isOrderProvider = order.provider.toString() === req.user._id.toString();
    const isOrderCustomer = order.customer.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (req.body.status !== undefined) {
      // Hanya penyedia pemilik pesanan ini atau admin yang berhak mengubah status
      if (!isOrderProvider && !isAdmin) {
        return res.status(403).json({
          message: 'Hanya penyedia jasa pemilik pesanan ini yang berhak mengubah status pengerjaan!'
        });
      }

      const matchedStatus = VALID_STATUSES.find(
        (s) => s.toLowerCase() === String(req.body.status).trim().toLowerCase()
      );
      if (!matchedStatus) {
        return res.status(400).json({
          message: `Status tidak valid. Pilihan status: ${VALID_STATUSES.join(', ')}`
        });
      }

      if (matchedStatus !== order.status) {
        const allowedNext = ALLOWED_TRANSITIONS[order.status] || [];
        if (!allowedNext.includes(matchedStatus)) {
          return res.status(400).json({
            message: `Transisi status dari "${order.status}" ke "${matchedStatus}" tidak diizinkan.`
          });
        }

        // Wajibkan pembayaran lunas melalui SkillMart sebelum pesanan dapat diselesaikan
        if (matchedStatus === 'Selesai' && order.paymentStatus !== 'Lunas (Escrow SkillMart)') {
          return res.status(400).json({
            message: 'Pesanan belum dibayar melalui SkillMart! Pelanggan wajib melunasi pembayaran terlebih dahulu sebelum status diubah menjadi Selesai.'
          });
        }

        // Tandai refund otomatis jika pesanan yang sudah lunas dibatalkan
        if (matchedStatus === 'Dibatalkan' && order.paymentStatus === 'Lunas (Escrow SkillMart)') {
          order.paymentStatus = 'Dikembalikan (Refund)';
        }

        order.status = matchedStatus;
      }
    }

    // Perubahan deskripsi/jadwal hanya oleh pelanggan pemesan (atau admin) selama masih Menunggu Konfirmasi
    if (req.body.requirementDescription || req.body.scheduledDate) {
      if (!isOrderCustomer && !isAdmin) {
        return res.status(403).json({
          message: 'Hanya pelanggan pemesan yang dapat mengubah rincian kebutuhan atau jadwal.'
        });
      }
      if (order.status !== 'Menunggu Konfirmasi') {
        return res.status(400).json({
          message: 'Rincian pesanan hanya dapat diubah saat status masih Menunggu Konfirmasi.'
        });
      }
      if (req.body.requirementDescription) {
        order.requirementDescription = req.body.requirementDescription;
      }
      if (req.body.scheduledDate) {
        order.scheduledDate = req.body.scheduledDate;
      }
    }

    await order.save();
    res.json(order);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

module.exports = router;
