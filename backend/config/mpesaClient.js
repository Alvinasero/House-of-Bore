// backend/config/mpesaClient.js
import Mpesa from 'mpesa-node';

const credentials = {
  consumerKey: process.env.MPESA_CONSUMER_KEY,
  consumerSecret: process.env.MPESA_CONSUMER_SECRET,
  initiatorPassword: process.env.MPESA_PASSKEY,
  securityCredential: process.env.MPESA_SECURITY_CREDENTIAL,
  certificatePath: 'keys/sandbox.cer', // optional for C2B
  environment: 'sandbox',
  shortCode: process.env.MPESA_SHORTCODE,
  lipaNaMpesaShortCode: process.env.MPESA_SHORTCODE,
  lipaNaMpesaShortPasskey: process.env.MPESA_PASSKEY,
};

const mpesa = new Mpesa(credentials);
export default mpesa;
