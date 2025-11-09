import express from "express";
import mpesa from "../config/mpesa.js";
import Order from "../models/Order.js";
import Product from "../models/product.js"; // Import the Product model
import Payment from "../models/payment.js"; // Import the Payment model
import requireAuth from '../middleware/auth.js'; // We need user context

const router = express.Router();

// Use requireAuth to get the logged-in user's details
router.post("/stk-push", requireAuth, async (req, res) => {
  // The frontend sends `total`, `phone`, and `items`.
  const { phone, total: amount, items, customerName, address } = req.body; // Destructure new fields

  // Basic validation to ensure we have the necessary data.
  if (!phone || amount === undefined || amount <= 0) {
    return res.status(400).json({ message: "Invalid request. Please provide a valid phone number and amount." });
  }

  try {
    const response = await mpesa.lipaNaMpesaOnline({
      BusinessShortCode: process.env.MPESA_BUSINESS_SHORT_CODE, //"174379"
      passKey: process.env.MPESA_PASSKEY,
      // The amount should be a number. Let's ensure it is.
      Amount: amount,
      PartyA: phone,
      PartyB: process.env.MPESA_BUSINESS_SHORT_CODE, // "174379" For CustomerPayBillOnline, PartyB is same as BusinessShortCode
      PhoneNumber: phone,
      CallBackURL: "https://house-of-bore-fashionhub.onrender.com/payments/callback",
      AccountReference: "HouseOfBore",
      TransactionDesc: "E-commerce payment",
      TransactionType: "CustomerPayBillOnline",
    });

    // --- SAVE PENDING TRANSACTION ---
    // Save the transaction details so we can retrieve them in the callback
    const newPayment = new Payment({
      checkoutRequestId: response.CheckoutRequestID,
      amount: amount,
      phone: phone,
      user: {
        id: req.user.id,
        name: req.user.name,
      },
      items: items, // Save the cart items
      customerName: customerName, // Save new field
      address: address,           // Save new field
    });
    await newPayment.save();

    console.log("STK push success:", response);
    // Send the CheckoutRequestID to the frontend
    res.json({
      message: "Payment initiated",
      checkoutRequestId: response.CheckoutRequestID,
    });
  } catch (err) {
    // Improved error logging to capture more details
    const errorMessage = err.response?.data?.errorMessage || err.message || "An unknown error occurred";
    console.error("STK push failed:", errorMessage);
    res.status(500).json({ message: "STK push failed", error: errorMessage });
  }
});

// M-PESA CALLBACK HANDLER
router.post("/callback", async (req, res) => {
  console.log("M-Pesa Callback Received:", JSON.stringify(req.body, null, 2));

  const callbackData = req.body.Body.stkCallback;
  const resultCode = callbackData.ResultCode;

  // Find the pending payment using the CheckoutRequestID
  const payment = await Payment.findOne({ checkoutRequestId: callbackData.CheckoutRequestID });
  if (!payment) {
    console.error(`❌ Payment with CheckoutRequestID ${callbackData.CheckoutRequestID} not found.`);
    return res.status(200).json({ ResultCode: 0, ResultDesc: "Accepted" });
  }

  payment.raw = req.body; // Store the full callback payload

  if (resultCode === 0) { // --- PAYMENT WAS SUCCESSFUL ---
    const metadata = callbackData.CallbackMetadata.Item;
    const transactionCode = metadata.find(i => i.Name === "MpesaReceiptNumber").Value;

    payment.mpesaReceiptNumber = transactionCode;
    payment.status = 'completed';

    try {
      const newOrder = new Order({
        user: payment.user.id,
        customerName: payment.user.name,
        items: payment.items, // Use the saved items
        total: payment.amount,
        phone: payment.phone,
        transactionCode: transactionCode,
        status: 'Paid', // Or 'Processing'
        address: payment.address, // Use the saved address
      });
      await newOrder.save();

      // --- DECREMENT STOCK ---
      for (const item of payment.items) {
        await Product.findByIdAndUpdate(item.id, {
          $inc: { stock: -item.qty } // Decrement stock by the quantity purchased
        });
      }
      console.log("📦 Stock updated for purchased items.");

      console.log("📦 Order created successfully:", newOrder._id);
    } catch (orderError) {
      console.error("❌ Error creating order after payment:", orderError);
    }

  } else {
    // --- PAYMENT FAILED OR WAS CANCELLED ---
    console.log("❌ Payment failed or was cancelled. Reason:", callbackData.ResultDesc);
    payment.status = 'failed';
  }

  await payment.save();

  // Respond to Safaricom to acknowledge receipt of the callback
  res.status(200).json({ ResultCode: 0, ResultDesc: "Accepted" });
});


// --- POLLING ENDPOINT ---
router.get('/status/:checkoutRequestId', async (req, res) => {
  const { checkoutRequestId } = req.params;
  try {
    const payment = await Payment.findOne({ checkoutRequestId });
    if (!payment) {
      return res.status(404).json({ status: 'not_found' });
    }
    res.json({ status: payment.status }); // 'pending', 'completed', or 'failed'
  } catch (error) {
    console.error("Error fetching payment status:", error);
    res.status(500).json({ message: "Server Error" });
  }
});

export default router;
