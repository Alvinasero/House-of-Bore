import express from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import Admin from "../models/Admin.js";
import requireAuth from "../middleware/auth.js";

const router = express.Router();

/**
 * @route POST /auth/login
 * @desc Admin login
 * @access Public
 */
router.post("/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    // 1️⃣ Find admin by email
    const admin = await Admin.findOne({ email: email.toLowerCase() });
    if (!admin) {
      return res.status(400).json({ message: "Invalid email or password" });
    }

    // 2️⃣ Compare password
    const isMatch = await bcrypt.compare(password, admin.passwordHash);
    if (!isMatch) {
      return res.status(400).json({ message: "Invalid email or password" });
    }

    // 3️⃣ Create JWT token
    const token = jwt.sign(
      { adminId: admin._id, email: admin.email },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    // 4️⃣ Respond with token and admin data
    res.json({
      token,
      admin: {
        name: admin.name,
        email: admin.email,
      },
    });
  } catch (err) {
    console.error("❌ Login error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

/**
 * @route GET /api/admin/me
 * @desc Get current logged-in admin
 * @access Private
 */
router.get("/api/admin/me", requireAuth, async (req, res) => {
  try {
    const admin = await Admin.findById(req.admin.adminId).select("-passwordHash");
    if (!admin) return res.status(404).json({ message: "Admin not found" });
    res.json(admin);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

export default router;
