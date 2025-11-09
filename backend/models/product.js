import mongoose from 'mongoose';

const ProdSchema = new mongoose.Schema({
  name: String,
  description: String,
  price: Number,
  category: String,
  gender: String, // 'men' | 'women'
  size: String,
  image: String,
  
  stock: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now }
});

export default mongoose.model('Product', ProdSchema);