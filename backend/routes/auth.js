import express from 'express';
import { body, validationResult } from 'express-validator';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import Admin from '../models/Admin.js';

const router = express.Router();
// POST /auth/login
router.post('/login',
  body('email').isEmail(),
  body('password').isLength({ min: 6 }),
  async (req, res) => {
    // validation
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { email, password } = req.body;
    try {
      const admin = await Admin.findOne({ email: email.toLowerCase() });
      if (!admin) return res.status(401).json({ message: 'Invalid credentials' });

      const ok = await bcrypt.compare(password, admin.passwordHash); // Ensure this uses passwordHash
      if (!ok) return res.status(401).json({ message: 'Invalid credentials' });

      // Create JWT
      const payload = { adminId: admin._id, email: admin.email };
      const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '8h' });

      res.json({ token, admin: { email: admin.email, name: admin.name } }); // Add the name field
    } catch (err) {
      console.error(err);
      res.status(500).json({ message: 'Server error' });
    }
  }
);

export default router;
