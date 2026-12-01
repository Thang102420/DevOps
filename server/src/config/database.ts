import mongoose from 'mongoose';

export async function initializeDatabase(): Promise<void> {
  const uri = process.env.MONGODB_URI || process.env.MONGO_URI;
  if (!uri) throw new Error('Thiếu MONGODB_URI trong file server/.env');
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 15000 });
  console.log(`MongoDB Atlas connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
}

export async function closeDatabase(): Promise<void> {
  await mongoose.disconnect();
}
