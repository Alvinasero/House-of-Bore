const PDFDocument = require("pdfkit");
const fs = require("fs");

function generateReceipt(paymentInfo) {
  const doc = new PDFDocument();
  const fileName = `receipt-${Date.now()}.pdf`;
  doc.pipe(fs.createWriteStream(`./receipts/${fileName}`));

  doc.fontSize(18).text("E-Commerce Shop Receipt", { align: "center" });
  doc.moveDown();
  doc.text(`Transaction Code: ${paymentInfo.transactionCode}`);
  doc.text(`Amount Paid: KES ${paymentInfo.amount}`);
  doc.text(`Phone: ${paymentInfo.phone}`);
  doc.text(`Date: ${new Date().toLocaleString()}`);
  doc.end();

  return fileName;
}

module.exports = generateReceipt;
