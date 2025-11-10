import express from "express";
import mpesa from "../config/mpesa.js";
import Order from "../models/Order.js";
import Product from "../models/product.js"; // Import the Product model
import Payment from "../models/payment.js"; // Import the Payment model
import requireAuth from '../middleware/auth.js'; // We need user context
import generateReceipt from "../utils/generateReceipt.js"; // Import the receipt generator
import fs from "fs";
import path from "path";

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
      CallBackURL: "https://house-of-bore-fashionhub.onrender.com/api/payments/callback",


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
  console.log("--- M-Pesa Callback Received ---");
  console.log(JSON.stringify(req.body, null, 2));

  // It's crucial to wrap the entire logic in a try...catch block
  // to ensure you always send a success response to Safaricom.
  try {
    const callbackData = req.body.Body.stkCallback;
    if (!callbackData) {
      throw new Error("Invalid callback payload structure received.");
    }

    const resultCode = callbackData.ResultCode;
    const checkoutRequestId = callbackData.CheckoutRequestID;

    console.log(`Processing callback for CheckoutRequestID: ${checkoutRequestId}`);

    const payment = await Payment.findOne({ checkoutRequestId: checkoutRequestId });
    if (!payment) {
      console.error(`❌ Payment with CheckoutRequestID ${checkoutRequestId} not found.`);
      // Still respond with success to prevent Safaricom from retrying.
      return res.status(200).json({ ResultCode: 0, ResultDesc: "Accepted" });
    }

    payment.raw = req.body; // Store the full callback payload for debugging

    if (resultCode === 0) { // --- PAYMENT WAS SUCCESSFUL ---
      console.log("✅ Payment successful.");
      const metadata = callbackData.CallbackMetadata.Item;
      const transactionCode = metadata.find(i => i.Name === "MpesaReceiptNumber").Value;

      payment.mpesaReceiptNumber = transactionCode;
      payment.status = 'completed';

      const newOrder = new Order({
        user: payment.user.id,
        customerName: payment.customerName, // Use the name from the payment record
        address: payment.address,         // Use the address from the payment record
        items: payment.items,
        total: payment.amount,
        phone: payment.phone,
        transactionCode: transactionCode, // This was correct
        status: 'Paid',
      });
      await newOrder.save();
      console.log(`📦 Order created successfully: ${newOrder._id}`);

      for (const item of payment.items) {
        await Product.findByIdAndUpdate(item.id, { $inc: { stock: -item.qty } });
      }
      console.log("📦 Stock updated for purchased items.");

      // --- GENERATE RECEIPT ---
      await generateReceipt(newOrder);

    } else { // --- PAYMENT FAILED OR WAS CANCELLED ---
      console.log("❌ Payment failed or was cancelled. Reason:", callbackData.ResultDesc);
      payment.status = 'failed';
    }

    await payment.save();
    console.log(`💾 Payment record ${payment._id} updated to status: ${payment.status}`);

  } catch (error) {
    console.error("--- 🚨 UNHANDLED ERROR IN CALLBACK ---");
    console.error(error);
  }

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

// @route   GET /api/payments/receipt/:orderId
// @desc    Download a PDF receipt for an order
// @access  Private
router.get("/receipt/:orderId", requireAuth, async (req, res) => {
  const { orderId } = req.params;

  try {
    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    // Verify that the user owns the order
    if (order.user.toString() !== req.user.id) {
      return res.status(403).json({ message: "Unauthorized" });
    }

    const receiptPath = path.resolve(process.cwd(), 'receipts', `receipt-${order.transactionCode}.pdf`);

    // Check if the receipt file exists
    if (!fs.existsSync(receiptPath)) {
      return res.status(404).json({ message: "Receipt not found. It might still be generating." });
    }

    // Set appropriate headers for file download
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="receipt-${order.transactionCode}.pdf"`);

    // Stream the file to the response
    fs.createReadStream(receiptPath).pipe(res);
  } catch (error) {
    console.error("Error fetching receipt:", error);
    res.status(500).json({ message: "Server error while fetching receipt" });
  }
});

export default router;
