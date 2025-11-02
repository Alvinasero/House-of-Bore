import dotenv from 'dotenv';
import axios from 'axios';
dotenv.config();

// Get access token from Daraja
async function getAccessToken() {
  const consumerKey = process.env.MPESA_CONSUMER_KEY;
  const consumerSecret = process.env.MPESA_CONSUMER_SECRET;
  const auth = Buffer.from(`${consumerKey}:${consumerSecret}`).toString('base64');

  const response = await axios.get(
    'https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials',
    { headers: { Authorization: `Basic ${auth}` } }
  );

  return response.data.access_token;
}

// Perform STK Push
export async function initiateSTKPush(phone, amount) {
  try {
    const token = await getAccessToken();

    const timestamp = new Date()
      .toISOString()
      .replace(/[-:TZ.]/g, '')
      .slice(0, 14); // e.g. 20251101150100

    const password = Buffer.from(
      process.env.MPESA_SHORTCODE + process.env.MPESA_PASSKEY + timestamp
    ).toString('base64');

    const payload = {
      BusinessShortCode: process.env.MPESA_SHORTCODE,
      Password: password,
      Timestamp: timestamp,
      TransactionType: 'CustomerPayBillOnline',
      Amount: amount,
      PartyA: phone, // Customer phone number e.g. 2547XXXXXXX
      PartyB: process.env.MPESA_SHORTCODE,
      PhoneNumber: phone,
      CallBackURL: process.env.MPESA_CALLBACK_URL,
      AccountReference: 'HouseOfBore',
      TransactionDesc: 'Payment for order'
    };

    const res = await axios.post(
      'https://sandbox.safaricom.co.ke/mpesa/stkpush/v1/processrequest',
      payload,
      { headers: { Authorization: `Bearer ${token}` } }
    );

    console.log('STK Push initiated successfully');
    return res.data;
  } catch (err) {
    console.error('Error initiating STK Push:', err.response?.data || err.message);
    throw err;
  }
}

/* let unirest = require('unirest');
let req = unirest('GET', 'https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials')
.headers({ 'Authorization': 'Basic SVkySmZraTA3Mm1zOG1qRWhEUlprdFhxOWhoUDJsNnRrSFJEOWZVUEdlQ1VZdnI3OmNkNFgyZ05pTmRKeVlPV0ZoeHRxSUhBdmMwQ0RCYlViRk8ya0FaV1M3QXZBOEtWSThaU3BjREdOMWttQURDZ2g=' })
.send()
.end(res => {
    if (res.error) throw new Error(res.error);
    console.log(res.raw_body);
}); */