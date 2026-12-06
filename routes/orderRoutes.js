const express = require('express');
const mongoose = require('mongoose');
const Order = require('../models/Order');
const Service = require('../models/Service');
const User = require('../models/User');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

const VALID_STATUSES = [
  'Menunggu Konfirmasi',
  'Diterima',
  'Sedang Dikerjakan',
  'Selesai',
  'Dibatalkan'
];

// GET /api/orders/revenue/summary (Diproteksi JWT - Laporan Penghasilan Platform SkillMart dari Komisi & Akun Premium)
router.get('/revenue/summary', protect, async (req, res) => {
  try {
    const paidOrders = await Order.find({ paymentStatus: 'Lunas (Escrow SkillMart)' });
    const premiumUsers = await User.find({ isPremium: true });

    const totalFeeRevenue = paidOrders.reduce((acc, o) => acc + (o.platformFee || 0), 0);
    const totalTransactionVolume = paidOrders.reduce((acc, o) => acc + (o.totalAmount || 0), 0);
    const totalPremiumRevenue = premiumUsers.reduce((acc, u) => acc + (u.premiumPrice || 0), 0);

    res.json({
      totalPaidOrders: paidOrders.length,
      totalTransactionVolume,
      totalFeeRevenue,
      totalPremiumUsers: premiumUsers.length,
      totalPremiumRevenue,
      totalSkillMartIncome: totalFeeRevenue + totalPremiumRevenue
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/orders (Diproteksi JWT)
router.get('/', protect, async (req, res) => {
  try {
    const orders = await Order.find({
      $or: [{ customer: req.user._id }, { provider: req.user._id }]
    })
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

    // REVISI DOSEN NO. 1: Penyedia jasa tidak boleh memesan layanan jasanya sendiri
    const providerIdStr = service.provider?._id
      ? service.provider._id.toString()
      : service.provider.toString();

    const isSameId = providerIdStr === req.user._id.toString();
    const isSameEmail =
      service.provider?.email &&
      req.user?.email &&
      service.provider.email.trim().toLowerCase() === req.user.email.trim().toLowerCase();

    let isSameName = false;
    if (service.provider?.name && req.user?.name) {
      const pName = service.provider.name.trim().toLowerCase();
      const uName = req.user.name.trim().toLowerCase();
      isSameName = pName === uName || pName.includes(uName) || uName.includes(pName);
    }

    const isProviderAccount = req.user?.role === 'penyedia';

    if (isSameId || isSameEmail || isSameName || isProviderAccount) {
      return res.status(400).json({
        message: 'Penyedia jasa tidak dapat menggunakan atau memesan layanan jasanya sendiri! Silakan gunakan akun Pelanggan lain.'
      });
    }

    // REVISI DOSEN NO. 2 & 3: Perhitungan Biaya Layanan Platform SkillMart (10% Reguler, 5% jika Penyedia Seller PRO atau Pelanggan Member VIP PRO)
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

// PUT /api/orders/:id/pay (Diproteksi JWT - Revisi Dosen No. 2: Pembayaran Pelanggan Lewat SkillMart)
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

// PUT /api/orders/:id (Diproteksi JWT - Update status pengerjaan HANYA oleh Penyedia Jasa / Admin)
router.put('/:id', protect, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'ID pesanan tidak valid' });
    }

    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Pesanan tidak ditemukan' });

    const isOrderProvider = order.provider.toString() === req.user._id.toString();
    const isProviderOrAdmin = isOrderProvider || req.user.role === 'penyedia' || req.user.role === 'admin';

    if (req.body.status) {
      if (!isProviderOrAdmin) {
        return res.status(403).json({
          message: 'Hanya Penyedia Jasa yang berhak mengubah status pengerjaan pesanan!'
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

      // Wajibkan pembayaran lunas melalui SkillMart sebelum pesanan dapat diselesaikan
      if (matchedStatus === 'Selesai' && order.paymentStatus !== 'Lunas (Escrow SkillMart)') {
        return res.status(400).json({
          message: 'Pesanan belum dibayar melalui SkillMart! Pelanggan wajib melunasi pembayaran terlebih dahulu sebelum status diubah menjadi Selesai.'
        });
      }

      order.status = matchedStatus;
    }

    if (req.body.requirementDescription) {
      order.requirementDescription = req.body.requirementDescription;
    }
    if (req.body.scheduledDate) {
      order.scheduledDate = req.body.scheduledDate;
    }

    await order.save();
    res.json(order);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

module.exports = router;
