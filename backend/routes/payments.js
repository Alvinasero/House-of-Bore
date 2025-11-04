import express from "express";
import mpesa from "../config/mpesaClient.js";
const router = express.Router();

router.post("/stk-push", async (req, res) => {
  const { phone, amount } = req.body;

  try {
    const response = await mpesa.lipaNaMpesaOnline({
      BusinessShortCode: "174379",
      Amount: amount,
      PartyA: phone,
      PartyB: "174379",
      PhoneNumber: phone,
      CallBackURL: "https://house-of-bore-fashionhub.onrender.com/payments/callback",
      AccountReference: "HouseOfBore",
      TransactionDesc: "E-commerce payment",
    });

    console.log("STK push success:", response);
    res.json({ message: "Payment initiated", data: response });
  } catch (err) {
    console.error("STK push failed:", err.response?.data || err.message);
    res.status(500).json({ message: "STK push failed", error: err.message });
  }
});

export default router;
