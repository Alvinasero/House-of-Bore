import express from 'express';
import Product from '../models/product.js';
import requireAuth from '../middleware/auth.js';
import upload from '../middleware/upload.js';

const router = express.Router();

// Get all products (public)
router.get('/', async (req, res) => {
  try {
    const list = await Product.find().sort({ createdAt: -1 });
    res.json(list);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// Create product (admin)
router.post('/', requireAuth, upload.single('image'), async (req, res) => {
  const { name, price, category, description } = req.body;
  if (!req.file) {
    return res.status(400).json({ message: 'Product image is required.' });
  }

  try {
    const p = new Product({
      name,
      price,
      category,
      description,
      image: req.file.filename // Save the path to the image
    });
    await p.save();
    res.status(201).json(p);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Error creating product' });
  }
});

// Update & Delete (admin)
router.put('/:id', requireAuth, async (req, res) => {
  const p = await Product.findByIdAndUpdate(req.params.id, req.body, { new: true });
  res.json(p);
});

router.delete('/:id', requireAuth, async (req, res) => {
  await Product.findByIdAndDelete(req.params.id);
  res.json({ message: 'Deleted' });
});

export default router;