import Mpesa from "mpesa-api";

const credentials = {
  clientKey: process.env.MPESA_CONSUMER_KEY,
  clientSecret: process.env.MPESA_CONSUMER_SECRET,
  initiatorPassword: process.env.MPESA_INITIATOR_PASSWORD || "",
  securityCredential: process.env.MPESA_SECURITY_CREDENTIAL || "",
  certificatePath: "", // optional for STK push
  environment: "sandbox", // or "production"
  shortCode: "174379", // sandbox paybill
  passKey: "bfb279f9aa9bdbcf158e97dd71a467cd2e0e67b20838e8b1e2a499848c1b8b24",
};

const mpesa = new Mpesa(credentials);

export default mpesa;
