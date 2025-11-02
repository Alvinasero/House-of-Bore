import mongoose from 'mongoose';
 
const connectDB = async () => {
  try {
    // The options object is no longer needed with modern Mongoose versions
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ MongoDB Connected');
  } catch (err) {
    console.error('❌ MongoDB connection error', err);
    process.exit(1);
  }
};
 
export default connectDB;