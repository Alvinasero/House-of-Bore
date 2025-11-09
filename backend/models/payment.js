import mongoose from 'mongoose';


const PaymentSchema = new mongoose.Schema({
    checkoutRequestId: { type: String, required: true, unique: true },
    mpesaReceiptNumber: String,
    amount: Number,
    phone: String,
    status: { type: String, enum: ['pending', 'completed', 'failed'], default: 'pending' },
    // --- Temporary data to be used for order creation on callback ---
    user: {
        id: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        name: String
    },
    customerName: String, // New field
    address: String,     // New field
    items: [{
        name: String,
        qty: Number,
        image: String,
        price: Number,
        id: String
    }],
    raw: Object, // To store the full M-Pesa callback payload
    createdAt: { type: Date, default: Date.now }
});
export default mongoose.model('Payment', PaymentSchema);