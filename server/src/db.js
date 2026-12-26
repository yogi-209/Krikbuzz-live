import mongoose from 'mongoose';

export async function connectDatabase() {
  const configuredUri = process.env.MONGODB_URI;
  const uri =
    !configuredUri || configuredUri.includes('paste-your-atlas') || configuredUri.includes('xxxx')
      ? 'mongodb://127.0.0.1:27017/krikbuzz'
      : configuredUri;
  if (!uri) {
    throw new Error('MONGODB_URI is not set');
  }
  await mongoose.connect(uri);
  console.log('Database connected');
}