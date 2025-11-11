import PDFDocument from "pdfkit";
import fs from "fs";
import path from "path";

// Helper to ensure directory exists
const ensureDirExists = async (dirPath) => {
  try {
    await fs.promises.mkdir(dirPath, { recursive: true });
  } catch (err) {
    if (err.code !== 'EEXIST') {
      throw err;
    }
  }
};

async function generateReceipt(order) {
  const receiptsDir = path.resolve(process.cwd(), 'receipts');
  await ensureDirExists(receiptsDir);

  // Create a document with specific margins
  const doc = new PDFDocument({ margin: 50 });

  const fileName = `receipt-${order.transactionCode}.pdf`;
  const filePath = path.join(receiptsDir, fileName);
  const writeStream = fs.createWriteStream(filePath);
  doc.pipe(writeStream);

  // --- STYLING CONSTANTS ---
  const primaryColor = "#444444";
  const accentColor = "#2c3e50"; // Dark Blue/Grey
  const highlightColor = "#27ae60"; // Green for money
  const lightGrey = "#f0f0f0";

  // --- HELPER FUNCTIONS ---
  function generateHr(doc, y) {
    doc.strokeColor("#aaaaaa")
       .lineWidth(1)
       .moveTo(50, y)
       .lineTo(550, y)
       .stroke();
  }

  function generateRow(doc, y, label, value) {
    doc.fontSize(10)
       .fillColor(primaryColor)
       .font("Helvetica-Bold")
       .text(label, 50, y)
       .font("Helvetica")
       .text(value, 200, y, { align: "left" });
  }

  // --- HEADER SECTION ---
  // If you have a logo, uncomment the line below and add the path
  // doc.image("path/to/logo.png", 50, 45, { width: 50 });

  doc.fillColor(accentColor)
     .fontSize(20)
     .font("Helvetica-Bold")
     .text("HOUSE OF BORE", 50, 57, { align: "left" }); // Adjust X if using logo

  doc.fontSize(10)
     .font("Helvetica")
     .text("Official Payment Receipt", 50, 80, { align: "left" });

  doc.fontSize(10)
     .text("123 Bore Street, Nairobi", 200, 65, { align: "right" })
     .text("support@houseofbore.com", 200, 80, { align: "right" });

  doc.moveDown();
  generateHr(doc, 100);

  // --- TRANSACTION DETAILS ---
  const customerTop = 130;

  doc.fontSize(14).font("Helvetica-Bold").text("Transaction Details", 50, customerTop);
  
  generateRow(doc, customerTop + 25, "Date:", new Date().toLocaleString());
  generateRow(doc, customerTop + 45, "Transaction Code:", order.transactionCode);
  generateRow(doc, customerTop + 65, "Order ID:", order._id);

  // --- CUSTOMER DETAILS ---
  const infoTop = 220;
  
  doc.fontSize(14).font("Helvetica-Bold").text("Customer Information", 50, infoTop);
  
  generateRow(doc, infoTop + 25, "Customer Name:", order.customerName);
  generateRow(doc, infoTop + 45, "Phone Number:", order.phone);
  
  // Handle multi-line address nicely
  doc.font("Helvetica-Bold").text("Delivery Address:", 50, infoTop + 65);
  doc.font("Helvetica").text(order.address, 200, infoTop + 65, { width: 300 });

  // --- TOTAL AMOUNT SECTION (Highlighted) ---
  const totalTop = 330;
  
  // Draw a background box for the total
  doc.rect(50, totalTop, 500, 50)
     .fill(lightGrey);
     
  doc.fillColor(primaryColor)
     .fontSize(12)
     .font("Helvetica-Bold")
     .text("TOTAL AMOUNT PAID", 70, totalTop + 18);

  doc.fillColor(highlightColor)
     .fontSize(18)
     .text(`KES ${order.total.toLocaleString()}`, 300, totalTop + 15, { align: "right" });

  // --- FOOTER ---
  const footerTop = 500;
  generateHr(doc, footerTop);
  
  doc.fontSize(10)
     .fillColor(primaryColor)
     .font("Helvetica-Oblique")
     .text("Thank you for shopping with House of Bore!", 50, footerTop + 15, { align: "center" });

  doc.fontSize(8)
     .text("For inquiries, please contact support or visit our website.", 50, footerTop + 30, { align: "center" });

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
