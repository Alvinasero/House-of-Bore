import express from "express";
import mpesa from "../config/mpesa.js";
import Order from "../models/Order.js"; // Import the Order model
const router = express.Router();

router.post("/stk-push", async (req, res) => {
  // The frontend sends `total` and `phone`. Let's use the correct property names.
  const { phone, total: amount } = req.body;

  // Basic validation to ensure we have the necessary data.
  if (!phone || amount === undefined || amount <= 0) {
    return res.status(400).json({ message: "Invalid request. Please provide a valid phone number and amount." });
  }

  try {
    const response = await mpesa.lipaNaMpesaOnline({
      BusinessShortCode: process.env.MPESA_BUSINESS_SHORT_CODE,//"174379"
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

    console.log("STK push success:", response);
    res.json({ message: "Payment initiated", data: response });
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

  if (resultCode === 0) {
    // --- PAYMENT WAS SUCCESSFUL ---
    console.log("✅ Payment successful.");

    const metadata = callbackData.CallbackMetadata.Item;
    const amount = metadata.find(i => i.Name === "Amount").Value;
    const transactionCode = metadata.find(i => i.Name === "MpesaReceiptNumber").Value;
    const phone = metadata.find(i => i.Name === "PhoneNumber").Value.toString();

    // NOTE: This is a simplified approach. In a real application, you would
    // temporarily store the cart details against the CheckoutRequestID when the
    // STK push is initiated, and retrieve them here to create the order.
    // For now, we cannot recreate the exact order as the cart data is lost.
    // We will create a placeholder order.

    try {
      const newOrder = new Order({
        // user: find user by phone or from a temporary store
        customerName: `User ${phone}`, // Placeholder
        items: [], // Placeholder - cart data is not available here
        total: amount,
        phone: phone,
        transactionCode: transactionCode,
        status: 'Paid',
      });

      await newOrder.save();
      console.log("📦 Order created successfully:", newOrder._id);

    } catch (orderError) {
      console.error("❌ Error creating order after payment:", orderError);
    }

  } else {
    // --- PAYMENT FAILED OR WAS CANCELLED ---
    console.log("❌ Payment failed or was cancelled. Reason:", callbackData.ResultDesc);
  }

  // Respond to Safaricom to acknowledge receipt of the callback
  res.status(200).json({ ResultCode: 0, ResultDesc: "Accepted" });
});

export default router;
