import express from 'express';
import { check, validationResult } from 'express-validator';
import Feedback from '../models/feedback.js';
import requireAuth from '../middleware/auth.js';

const router = express.Router();

// @route   GET /feedback
// @desc    Get all feedback
// @access  Private (Admin)
router.get('/', requireAuth, async (req, res) => {
  try {
    const feedbacks = await Feedback.find().sort({ date: -1 });
    res.json(feedbacks);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   POST /feedback
// @desc    Submit feedback
// @access  Public
router.post(
  '/',
  [
    check('name', 'Name is required').not().isEmpty(),
    check('email', 'Please include a valid email').isEmail(),
    check('subject', 'Subject is required').not().isEmpty(),
    check('message', 'Message is required').not().isEmpty(),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { name, email, subject, message } = req.body;

    try {
      const newFeedback = new Feedback({ name, email, subject, message });
      await newFeedback.save();
      res.status(201).json({ message: 'Feedback submitted successfully!' });
    } catch (err) {
      console.error(err.message);
      res.status(500).send('Server Error');
    }
  }
);

// @route   DELETE /feedback/:id
// @desc    Delete a feedback message
// @access  Private (Admin)
router.delete('/:id', requireAuth, async (req, res) => {
  try {
    const feedback = await Feedback.findByIdAndDelete(req.params.id);
    if (!feedback) return res.status(404).json({ message: 'Feedback not found' });
    res.json({ message: 'Feedback removed' });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

export default router;