import mongoose from "mongoose";

const ReturnSchema = new mongoose.Schema({
  orderId: { type: String, required: true },
  customerName: String,
  email: String,
  phone: String,
  reason: String,
  image: String, // proof photo (optional)
  status: { type: String, default: "Pending" },
  dateRequested: { type: Date, default: Date.now }
});

export default mongoose.model("Return", ReturnSchema);
