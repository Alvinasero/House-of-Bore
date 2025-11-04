import express from 'express';
import Payment from '../models/payment.js';
import Order from '../models/Order.js';
import { initiateSTKPush } from '../config/mpesa.js';
import requireAuth from '../middleware/auth.js';

const router = express.Router();

// @route   POST /payments/stk-push
// @desc    Initiate M-Pesa STK Push
// @access  Private
router.post('/stk-push', requireAuth, async (req, res) => {
    const { phone, total, items } = req.body;
    const user = req.user; // from requireAuth middleware

    // M-Pesa API requires the amount to be a whole number.
    // We round up to ensure the full amount is covered.
    const amount = Math.ceil(total);

    try {
        // Use the centralized function to initiate the STK push
        const stkResponse = await initiateSTKPush(phone, amount);

        const { CheckoutRequestID } = stkResponse;

        const newPayment = new Payment({
            phone,
            amount,
            items, // Store items temporarily
            user: { id: user.id, name: user.name }, // Store user info temporarily
            checkoutRequestId: CheckoutRequestID,
            status: 'pending'
        });
        await newPayment.save();

        res.json({ message: 'Payment initiated successfully. Please check your phone.' });

    } catch (error) {
        console.error('STK Push Error:', error.response ? error.response.data : error.message);
        res.status(500).json({ message: 'Failed to initiate payment.' });
    }
});

// @route   POST /payments/callback
// @desc    M-Pesa callback URL
// @access  Public
router.post('/callback', async (req, res) => {
    console.log('--- M-Pesa Callback Received ---');
    console.log(JSON.stringify(req.body, null, 2));

    const callbackData = req.body;
    const checkoutRequestId = callbackData.Body.stkCallback.CheckoutRequestID;

    try {
        const payment = await Payment.findOne({ checkoutRequestId });
        if (!payment) {
            console.log(`Payment record not found for CheckoutRequestID: ${checkoutRequestId}`);
            return res.status(404).json({ message: 'Payment record not found' });
        }

        if (callbackData.Body.stkCallback.ResultCode === 0) {
            // Payment was successful
            payment.status = 'completed';
            payment.mpesaReceiptNumber = callbackData.Body.stkCallback.CallbackMetadata.Item.find(item => item.Name === 'MpesaReceiptNumber').Value;
            payment.raw = callbackData;
            await payment.save();

            // --- CREATE THE ORDER HERE ---
            const order = new Order({
                user: payment.user.id,
                customerName: payment.user.name,
                items: payment.items,
                total: payment.amount,
                phone: payment.phone,
                status: 'Pending' // Or 'Processing'
            });
            await order.save();
            console.log(`Order ${order._id} created successfully after payment.`);

        } else {
            // Payment failed
            payment.status = 'failed';
            payment.raw = callbackData;
            await payment.save();
            console.log(`Payment failed for CheckoutRequestID: ${checkoutRequestId}`);
        }
    } catch (error) {
        console.error('Error processing M-Pesa callback:', error);
    }

    res.json({ message: 'Callback received' });
});

export default router;
