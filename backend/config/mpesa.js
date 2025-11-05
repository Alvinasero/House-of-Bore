import { Mpesa } from "mpesa-api";
import dotenv from "dotenv";

dotenv.config();

const credentials = {
    clientKey: process.env.MPESA_CONSUMER_KEY,
    clientSecret: process.env.MPESA_CONSUMER_SECRET,
    initiatorPassword: process.env.MPESA_INITIATOR_PASSWORD,
    securityCredential: process.env.MPESA_SECURITY_CREDENTIAL,
};

const environment = process.env.MPESA_ENV || "sandbox";

let mpesa;

try {
    mpesa = new Mpesa(credentials, environment);
} catch (error) {
    console.error("Failed to initialize M-Pesa client:", error.message);
    // You might want to export a dummy object or throw the error
    // depending on how you want your app to behave if M-Pesa config is missing.
    mpesa = {};
}

export default mpesa;