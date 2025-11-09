import mongoose from 'mongoose';

const orderSchema = new mongoose.Schema({
    customerName: { type: String, required: true }, 
    address: { type: String, required: true },   
    user: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        ref: 'User'
    },
    customerName: {
        type: String,
        required: true,
    },
    items: [{
        name: { type: String, required: true },
        qty: { type: Number, required: true },
        image: { type: String, required: true },
        price: { type: Number, required: true },
        id: { type: String, required: true }
    }],
    total: {
        type: Number,
        required: true,
        default: 0.0
    },
    phone: {
        type: String,
        required: true
    },
    transactionCode: {
        type: String,
    },
    status: {
        type: String,
        required: true,
        default: 'Pending'
    }
}, {
    timestamps: true
});

export default mongoose.model('Order', orderSchema);
