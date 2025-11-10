import PDFDocument from "pdfkit";
import fs from "fs";
import path from "path";

// Helper to ensure directory exists
const ensureDirExists = async (dirPath) => {
  try {
    // Use recursive true to create parent directories if they don't exist
    await fs.promises.mkdir(dirPath, { recursive: true });
  } catch (err) {
    // Ignore error if directory already exists
    if (err.code !== 'EEXIST') {
      throw err;
    }
  }
};

async function generateReceipt(order) {
  const receiptsDir = path.resolve(process.cwd(), 'receipts');
  await ensureDirExists(receiptsDir);

  const doc = new PDFDocument();
  const fileName = `receipt-${order.transactionCode}.pdf`;
  const filePath = path.join(receiptsDir, fileName);
  const writeStream = fs.createWriteStream(filePath);
  doc.pipe(writeStream);

  doc.fontSize(18).text("House of Bore - Official Receipt", { align: "center" });
  doc.moveDown(2);
  doc.fontSize(12);
  doc.text(`Transaction Code: ${order.transactionCode}`);
  doc.text(`Order ID: ${order._id}`);
  doc.text(`Customer: ${order.customerName}`);
  doc.text(`Delivery Address: ${order.address}`);
  doc.text(`Amount Paid: KES ${order.total.toLocaleString()}`);
  doc.text(`Phone Number: ${order.phone}`);
  doc.text(`Date: ${new Date().toLocaleString()}`);
  doc.moveDown();
  doc.text('Thank you for your purchase!');

  // Finalize the PDF and end the stream
  doc.end();

  return new Promise((resolve, reject) => {
    writeStream.on('finish', () => {
      console.log(`🧾 Receipt generated: ${fileName}`);
      resolve(fileName);
    });
    writeStream.on('error', reject);
  });
}

export default generateReceipt;
