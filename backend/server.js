import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import path from 'path';
import { fileURLToPath } from 'url';
import connectDB from "./config/db.js";
import feedbackRoutes from "./routes/feedback.js"; 
import authRoutes from "./routes/auth.js";
import orderRoutes from "./routes/orders.js";
import paymentRoutes from './routes/payments.js';
import returnRoutes from "./routes/returns.js";
import productRoutes from './routes/products.js';
import userRoutes from './routes/users.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// A more robust CORS configuration
app.use(cors({
  origin: '*', // Allow all origins
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'], // Allow all standard methods
  allowedHeaders: ['Content-Type', 'Authorization'], // Allow necessary headers
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

connectDB();

//routes
app.use("/api/users", userRoutes);
app.use("/api/feedback", feedbackRoutes); 
app.use("/api/auth", authRoutes);
app.use("/api/orders", orderRoutes);
app.use('/api/payments', paymentRoutes);
app.use("/api/returns", returnRoutes);
app.use('/api/products', productRoutes);

const _dirname = path.resolve();
app.use('/uploads', express.static(path.join(_dirname, '/uploads')));
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`✅ Server running on port ${PORT}`));
