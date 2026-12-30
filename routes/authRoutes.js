const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const PremiumTransaction = require('../models/PremiumTransaction');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' });
};

const ALLOWED_PUBLIC_ROLES = ['pelanggan', 'penyedia'];

const PREMIUM_PLANS = {
  Bulanan: { price: 49000, days: 30 },
  Tahunan: { price: 399000, days: 365 }
};

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, role, bio, contact, portfolio } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Nama, email, dan password wajib diisi' });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: 'Password minimal harus 6 karakter' });
    }

    // Validasi whitelist role agar pengguna publik tidak dapat mendaftar sebagai admin
    if (role && !ALLOWED_PUBLIC_ROLES.includes(role)) {
      return res.status(400).json({
        message: 'Peran tidak valid. Pilihan peran publik hanya: pelanggan atau penyedia'
      });
    }
    const safeRole = ALLOWED_PUBLIC_ROLES.includes(role) ? role : 'pelanggan';

    const userExists = await User.findOne({ email: email.toLowerCase().trim() });
    if (userExists) {
      return res.status(400).json({ message: 'Email sudah terdaftar' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password: hashedPassword,
      role: safeRole,
      bio: bio || '',
      contact: contact || '',
      portfolio: Array.isArray(portfolio) ? portfolio : []
    });

    res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      isPremium: user.isPremium,
      premiumPlan: user.premiumPlan,
      token: generateToken(user._id)
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email dan password wajib diisi' });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });

    if (user && (await bcrypt.compare(password, user.password))) {
      res.json({
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isPremium: user.isPremium,
        premiumPlan: user.premiumPlan,
        premiumUntil: user.premiumUntil,
        token: generateToken(user._id)
      });
    } else {
      res.status(401).json({ message: 'Email atau kata sandi salah' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/auth/profile (Diproteksi JWT)
router.get('/profile', protect, (req, res) => {
  res.json(req.user);
});

// PUT /api/auth/upgrade-premium (Diproteksi JWT - Menyimpan riwayat transaksi PRO/VIP)
router.put('/upgrade-premium', protect, async (req, res) => {
  try {
    const planKey = req.body.plan === 'Tahunan' ? 'Tahunan' : 'Bulanan';
    const planConfig = PREMIUM_PLANS[planKey];
    const allowedMethods = ['QRIS SkillMart', 'Virtual Account Bank', 'E-Wallet SkillPay'];
    const paymentMethod = allowedMethods.includes(req.body.paymentMethod)
      ? req.body.paymentMethod
      : 'QRIS SkillMart';

    // Jika langganan masih aktif, perpanjang dari tanggal berakhir sebelumnya
    const currentUser = await User.findById(req.user._id);
    const now = new Date();
    const baseDate =
      currentUser?.isPremium && currentUser?.premiumUntil && currentUser.premiumUntil > now
        ? new Date(currentUser.premiumUntil)
        : now;

    const expiresDate = new Date(baseDate);
    expiresDate.setDate(expiresDate.getDate() + planConfig.days);

    // Catat ke riwayat transaksi agar perpanjangan tidak menimpa pendapatan sebelumnya
    const transaction = await PremiumTransaction.create({
      user: req.user._id,
      plan: planKey,
      amount: planConfig.price,
      paymentMethod,
      paidAt: now,
      expiresAt: expiresDate
    });

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      {
        isPremium: true,
        premiumPlan: planKey,
        premiumPrice: planConfig.price,
        premiumUntil: expiresDate
      },
      { new: true }
    ).select('-password');

    res.json({
      message: `Selamat! Akun Anda berhasil di-upgrade ke SkillMart Premium (${planKey}). Biaya langganan Rp${planConfig.price.toLocaleString('id-ID')} tercatat sebagai penghasilan SkillMart.`,
      user: updatedUser,
      transaction
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

module.exports = router;
