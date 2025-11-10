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

async function generateReceipt(paymentInfo) {
  const receiptsDir = path.resolve(process.cwd(), 'receipts');
  await ensureDirExists(receiptsDir);

  const doc = new PDFDocument();
  const fileName = `receipt-${Date.now()}.pdf`;
  const filePath = path.join(receiptsDir, fileName);
  doc.pipe(fs.createWriteStream(filePath));

  doc.fontSize(18).text("House of Bore - Official Receipt", { align: "center" });
  doc.moveDown(2);
  doc.fontSize(12);
  doc.text(`Transaction Code: ${paymentInfo.transactionCode}`);
  doc.text(`Amount Paid: KES ${paymentInfo.amount.toLocaleString()}`);
  doc.text(`Phone Number: ${paymentInfo.phone}`);
  doc.text(`Date: ${new Date().toLocaleString()}`);
  doc.moveDown();
  doc.text('Thank you for your purchase!');
  doc.end();

  console.log(`🧾 Receipt generated: ${fileName}`);
  return fileName;
}

export default generateReceipt;
