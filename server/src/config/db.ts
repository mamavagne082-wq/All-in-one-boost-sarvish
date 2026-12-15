import mongoose from 'mongoose';

let listenersRegistered = false;

function registerConnectionListeners(): void {
  if (listenersRegistered) return;
  listenersRegistered = true;

  mongoose.connection.on('connected', () => {
    console.log('MongoDB Connected');
  });

  mongoose.connection.on('error', (err: Error) => {
    console.error('MongoDB connection error:', err.message);
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('MongoDB disconnected');
  });
}

export async function connectDB(): Promise<boolean> {
  const mongoUri = process.env.MONGODB_URI?.trim();

  if (!mongoUri) {
    console.error(
      'MONGODB_URI is not set in .env. Database routes will return 503 until MONGODB_URI is configured.'
    );
    return false;
  }

  registerConnectionListeners();

  try {
    await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 5000,
    });
    return true;
  } catch (err) {
    console.error('MongoDB initial connection failed:', (err as Error).message);
    return false;
  }
}

export default connectDB;
