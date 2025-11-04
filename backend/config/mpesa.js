import dotenv from "dotenv";
import express from "express";
import axios from "axios";

dotenv.config();

// Get access token from Daraja
async function getAccessToken() {
  try {
    const consumerKey = process.env.MPESA_CONSUMER_KEY;
    const consumerSecret = process.env.MPESA_CONSUMER_SECRET;

    if (!consumerKey || !consumerSecret) {
      throw new Error("Missing M-Pesa credentials in environment variables");
    }

    const auth = Buffer.from(`${consumerKey}:${consumerSecret}`).toString("base64");

    const { data } = await axios.get(
      "https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials",
      { headers: { Authorization: `Basic ${auth}` } }
    );

    return data.access_token;
  } catch (error) {
    console.error("❌ Error generating access token:", error.message);
    throw error;
  }
}

// Perform STK Push
export async function initiateSTKPush(phone, amount) {
  try {
    const token = await getAccessToken();

    // Generate timestamp in YYYYMMDDHHMMSS format
    const now = new Date();
    const timestamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(
      now.getDate()
    ).padStart(2, "0")}${String(now.getHours()).padStart(2, "0")}${String(
      now.getMinutes()
    ).padStart(2, "0")}${String(now.getSeconds()).padStart(2, "0")}`;

    const shortcode = process.env.MPESA_SHORTCODE;
    const passkey = process.env.MPESA_PASSKEY;

    if (!shortcode || !passkey) {
      throw new Error("Missing shortcode or passkey in environment variables");
    }

    const password = Buffer.from(`${shortcode}${passkey}${timestamp}`).toString("base64");

    const payload = {
      BusinessShortCode: shortcode,
      Password: password,
      Timestamp: timestamp,
      TransactionType: "CustomerPayBillOnline",
      Amount: Number(amount),
      PartyA: phone,
      PartyB: shortcode,
      PhoneNumber: phone,
      CallBackURL: process.env.MPESA_CALLBACK_URL,
      AccountReference: "HouseOfBore",
      TransactionDesc: "Payment for order",
    };

    const { data } = await axios.post(
      "https://sandbox.safaricom.co.ke/mpesa/stkpush/v1/processrequest",
      payload,
      { headers: { Authorization: `Bearer ${token}` } }
    );

    console.log("✅ STK Push initiated successfully:", data);
    return data;
  } catch (err) {
    console.error("❌ Error initiating STK Push:", err.response?.data || err.message);
    throw err;
  }
}
