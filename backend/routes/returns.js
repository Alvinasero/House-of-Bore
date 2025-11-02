import express from 'express';
import Return from '../models/return.js';
import upload from '../middleware/upload.js';
import requireAuth from '../middleware/auth.js';

const router = express.Router();

// @route   GET /returns
// @desc    Get all return requests
// @access  Private (Admin)

// @route   GET /returns/my-returns
// @desc    Get logged in user's return requests
// @access  Private
router.get('/my-returns', requireAuth, async (req, res) => {
    try {
        // req.user.email is available from the JWT token
        const returns = await Return.find({ email: req.user.email }).sort({ dateRequested: -1 });
        res.json(returns);
    } catch (error) {
        console.error('Fetch my-returns error:', error);
        res.status(500).json({ message: 'Server Error' });
    }
});

// @route   POST /
// @desc    Create a return request



router.get('/', requireAuth, async (req, res) => {
  try {
    const returns = await Return.find().sort({ dateRequested: -1 });
    res.json(returns);
  } catch (err) {
    res.status(500).json({ message: 'Server Error', error: err.message });
  }
});

// @route   POST /returns
// @desc    Create a new return request
// @access  Public
router.post('/', upload.single('image'), async (req, res) => {
  try {
    console.log("Body:", req.body);
    console.log("File:", req.file);

    const { orderId, customerName, email, phone, reason } = req.body;
    if (!orderId) {
      return res.status(400).json({ message: "Missing orderId" });
    }

    const image = req.file ? `/uploads/${req.file.filename}` : null;

    const newReturn = new Return({
      orderId,
      customerName,
      email,
      phone,
      reason,
      image,
    });

    await newReturn.save();
    res.status(201).json({ message: 'Return request submitted successfully!' });
  } catch (err) {
    console.error('Error creating return request:', err);
    res.status(500).json({ message: 'Error submitting return request', error: err.message });
  }
});

// @route   PUT /returns/:id
// @desc    Update a return status
// @access  Private (Admin)
router.put('/:id', requireAuth, async (req, res) => {
  const { status } = req.body;
  await Return.findByIdAndUpdate(req.params.id, { status });
  res.json({ message: `Return status updated to ${status}` });
});

// @route   DELETE /returns/:id
// @desc    Delete a return request
// @access  Private (Admin)
router.delete('/:id', requireAuth, async (req, res) => {
  try {
    await Return.findByIdAndDelete(req.params.id);
    res.json({ message: 'Return request deleted successfully' });
  } catch (err) {
    res.status(500).json({ message: 'Server Error', error: err.message });
  }
});

export default router;
