const express = require('express');
const mongoose = require('mongoose');
const Service = require('../models/Service');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// GET /api/services (Publik)
router.get('/', async (req, res) => {
  try {
    const { search, category, categoryId } = req.query;
    const filter = {};

    if (search) {
      filter.title = { $regex: search, $options: 'i' };
    }
    if (category || categoryId) {
      filter.category = category || categoryId;
    }

    const services = await Service.find(filter)
      .populate('provider', 'name email contact bio isPremium premiumPlan')
      .populate('category', 'name description');

    // Prioritaskan tampilan layanan dari penyedia jasa Akun Premium di urutan atas
    services.sort((a, b) => {
      const aPrem = a.provider?.isPremium ? 1 : 0;
      const bPrem = b.provider?.isPremium ? 1 : 0;
      return bPrem - aPrem;
    });

    res.json(services);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/services/:id (Publik)
router.get('/:id', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'ID jasa tidak valid' });
    }

    const service = await Service.findById(req.params.id)
      .populate('provider', 'name email contact bio portfolio isPremium premiumPlan')
      .populate('category', 'name description');
    if (!service) return res.status(404).json({ message: 'Jasa tidak ditemukan' });
    res.json(service);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST /api/services (Diproteksi JWT)
router.post('/', protect, async (req, res) => {
  try {
    const categoryRef = req.body.category || req.body.categoryId;
    const { title, description, price, estimatedDays } = req.body;

    if (!categoryRef || !title || !description || price === undefined) {
      return res.status(400).json({
        message: 'Field category (atau categoryId), title, description, dan price wajib diisi'
      });
    }

    const service = await Service.create({
      provider: req.user._id,
      category: categoryRef,
      title: title.trim(),
      description,
      price: Number(price),
      estimatedDays: estimatedDays || '2-3 hari kerja'
    });
    res.status(201).json(service);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// PUT /api/services/:id (Diproteksi JWT)
router.put('/:id', protect, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'ID jasa tidak valid' });
    }

    const service = await Service.findById(req.params.id);
    if (!service) return res.status(404).json({ message: 'Jasa tidak ditemukan' });

    if (service.provider.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Bukan pemilik jasa ini' });
    }

    const updateData = { ...req.body };
    if (updateData.categoryId && !updateData.category) {
      updateData.category = updateData.categoryId;
    }

    const updatedService = await Service.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    );
    res.json(updatedService);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// DELETE /api/services/:id (Diproteksi JWT)
router.delete('/:id', protect, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'ID jasa tidak valid' });
    }

    const service = await Service.findById(req.params.id);
    if (!service) return res.status(404).json({ message: 'Jasa tidak ditemukan' });

    if (service.provider.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Bukan pemilik jasa ini' });
    }

    await service.deleteOne();
    res.json({ message: 'Jasa berhasil dihapus' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
