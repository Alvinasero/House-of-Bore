// run with: npm run create-admin -- your-email@example.com your-password
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import Admin from '../models/Admin.js'; // Use the correct (uppercase A) model

dotenv.config();

async function main() {
  await mongoose.connect(process.env.MONGO_URI);
  const email = process.argv[2];
  const password = process.argv[3];
  
  if (!email || !password) {
    console.error('\nUsage: npm run create-admin -- <email> <password>\n');
    process.exit(1);
  }
  
  const existing = await Admin.findOne({ email: email.toLowerCase() });
  if (existing) {
    console.log(`Admin with email "${email}" already exists.`);
    process.exit(0);
  }
  
  const hash = await bcrypt.hash(password, 10);
  const admin = new Admin({ email: email.toLowerCase(), passwordHash: hash, name: 'Admin' });
  await admin.save();
  console.log(`✅ Admin created successfully for email: ${admin.email}`);
  process.exit(0);
}

main().catch(err => { console.error('❌ Error creating admin:', err); process.exit(1); });
