const express = require('express');
const mongoose = require('mongoose');
const Review = require('../models/Review');
const Order = require('../models/Order');
const Service = require('../models/Service');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// GET /api/reviews (Publik - sesuai Laporan Diskusi, mendukung filter ?serviceId=...)
router.get('/', async (req, res) => {
  try {
    const filter = {};
    if (req.query.serviceId || req.query.service) {
      filter.service = req.query.serviceId || req.query.service;
    }

    const reviews = await Review.find(filter)
      .populate('customer', 'name')
      .populate('service', 'title price')
      .sort({ createdAt: -1 });
    res.json(reviews);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/reviews/:serviceId (Publik - berdasarkan ID jasa)
router.get('/:serviceId', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.serviceId)) {
      return res.status(400).json({ message: 'ID jasa tidak valid' });
    }

    const reviews = await Review.find({ service: req.params.serviceId })
      .populate('customer', 'name')
      .populate('service', 'title price')
      .sort({ createdAt: -1 });
    res.json(reviews);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST /api/reviews (Diproteksi JWT)
router.post('/', protect, async (req, res) => {
  try {
    const targetOrderId = req.body.orderId || req.body.order;
    const { rating, comment } = req.body;

    if (!targetOrderId || rating === undefined || !comment) {
      return res.status(400).json({
        message: 'Field orderId, rating (1-5), dan comment wajib diisi'
      });
    }

    if (!mongoose.Types.ObjectId.isValid(targetOrderId)) {
      return res.status(400).json({ message: 'ID pesanan (orderId) tidak valid' });
    }

    const order = await Order.findById(targetOrderId);
    if (!order) return res.status(404).json({ message: 'Pesanan tidak ditemukan' });

    if (order.customer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Anda tidak berhak mengulas pesanan ini' });
    }
    if (order.status !== 'Selesai') {
      return res.status(400).json({ message: 'Ulasan hanya dapat diberikan jika pesanan sudah Selesai' });
    }

    const existingReview = await Review.findOne({ order: order._id });
    if (existingReview) {
      return res.status(400).json({ message: 'Pesanan ini sudah pernah diberikan ulasan' });
    }

    const review = await Review.create({
      order: order._id,
      service: order.service,
      customer: req.user._id,
      rating: Number(rating),
      comment: comment.trim()
    });

    const allReviews = await Review.find({ service: order.service });
    const avgRating = allReviews.reduce((acc, item) => item.rating + acc, 0) / allReviews.length;

    await Service.findByIdAndUpdate(order.service, {
      ratingAverage: Number(avgRating.toFixed(1)),
      totalReviews: allReviews.length
    });

    res.status(201).json(review);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

module.exports = router;
