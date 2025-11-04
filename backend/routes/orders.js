import express from 'express';
import Order from '../models/Order.js';
import requireAuth from '../middleware/auth.js';

const router = express.Router();

// @route   POST /orders
// @desc    Create a new order
// @access  Private
router.post('/', requireAuth, async (req, res) => {
    const { items, total, phone, transactionCode } = req.body;

    if (!items || items.length === 0) {
        return res.status(400).json({ message: 'No order items' });
    }

    try {
        const order = new Order({
            user: req.user.id, // from requireAuth middleware
            customerName: req.user.name, // from requireAuth middleware
            items,
            total,
            phone,
            transactionCode
        });

        const createdOrder = await order.save();
        res.status(201).json(createdOrder);
    } catch (error) {
        console.error('Order creation error:', error);
        res.status(500).json({ message: 'Server Error' });
    }
});

// @route   GET /orders/my-orders
// @desc    Get logged in user's orders
// @access  Private
router.get('/my-orders', requireAuth, async (req, res) => {
    try {
        const orders = await Order.find({ user: req.user.id }).sort({ createdAt: -1 });
        res.json(orders);
    } catch (error) {
        console.error('Fetch my-orders error:', error);
        res.status(500).json({ message: 'Server Error' });
    }
});

// @route   GET /orders/recent
// @desc    Get recent orders (for admin)
// @access  Private (Admin - handled by requireAuth checking isAdmin)
router.get('/recent', requireAuth, async (req, res) => {
    // An admin request will have `req.admin` set by the middleware.
    // A regular user request will have `req.user` and will not have `req.admin`.
    // So we just need to check for the existence of `req.admin`.
    if (!req.admin) {
        return res.status(403).json({ message: 'Not authorized' });
    }
    try {
        const orders = await Order.find({}).sort({ createdAt: -1 }).limit(20);
        res.json(orders);
    } catch (err) {
        res.status(500).json({ message: 'Server Error' });
    }
});

// @route   PUT /orders/:id/refund
// @desc    Update an order status to 'Refunded'
// @access  Private (Admin)
router.post('/:id/refund', requireAuth, async (req, res) => {
    if (!req.admin) {
        return res.status(403).json({ message: 'Not authorized, admins only.' });
    }

    try {
        const order = await Order.findById(req.params.id);

        if (order) {
            order.status = 'Refunded';
            await order.save();
            res.json({ message: 'Order has been marked as refunded.' });
        } else {
            res.status(404).json({ message: 'Order not found' });
        }
    } catch (error) {
        res.status(500).json({ message: 'Server Error' });
    }
});

// @route   DELETE /orders/:id
// @desc    Delete an order
// @access  Private (Admin)
router.delete('/:id', requireAuth, async (req, res) => {
    if (!req.admin) {
        return res.status(403).json({ message: 'Not authorized, admins only.' });
    }

    try {
        const order = await Order.findByIdAndDelete(req.params.id);
        if (!order) {
            return res.status(404).json({ message: 'Order not found' });
        }
        res.json({ message: 'Order deleted successfully.' });
    } catch (error) {
        res.status(500).json({ message: 'Server Error' });
    }
});

export default router;