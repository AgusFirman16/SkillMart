const express = require('express');
const mongoose = require('mongoose');
const Order = require('../models/Order');
const Service = require('../models/Service');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

const VALID_STATUSES = [
  'Menunggu Konfirmasi',
  'Diterima',
  'Sedang Dikerjakan',
  'Selesai',
  'Dibatalkan'
];

// GET /api/orders (Diproteksi JWT)
router.get('/', protect, async (req, res) => {
  try {
    const orders = await Order.find({
      $or: [{ customer: req.user._id }, { provider: req.user._id }]
    })
      .populate('service', 'title price')
      .populate('customer', 'name email')
      .populate('provider', 'name email')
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
    const { requirementDescription, scheduledDate } = req.body;

    if (!targetServiceId || !requirementDescription || !scheduledDate) {
      return res.status(400).json({
        message: 'Field serviceId, requirementDescription, dan scheduledDate wajib diisi'
      });
    }

    if (!mongoose.Types.ObjectId.isValid(targetServiceId)) {
      return res.status(400).json({ message: 'ID jasa (serviceId) tidak valid' });
    }

    const service = await Service.findById(targetServiceId);
    if (!service) return res.status(404).json({ message: 'Jasa tidak ditemukan' });

    const order = await Order.create({
      customer: req.user._id,
      service: service._id,
      provider: service.provider,
      requirementDescription,
      scheduledDate,
      status: 'Menunggu Konfirmasi'
    });

    res.status(201).json(order);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// PUT /api/orders/:id (Diproteksi JWT)
router.put('/:id', protect, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'ID pesanan tidak valid' });
    }

    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Pesanan tidak ditemukan' });

    if (req.body.status) {
      const matchedStatus = VALID_STATUSES.find(
        (s) => s.toLowerCase() === String(req.body.status).trim().toLowerCase()
      );
      if (!matchedStatus) {
        return res.status(400).json({
          message: `Status tidak valid. Pilihan status: ${VALID_STATUSES.join(', ')}`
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
