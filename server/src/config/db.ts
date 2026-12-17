import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import type { MongoMemoryServer as MongoMemoryServerType } from 'mongodb-memory-server';

let listenersRegistered = false;
let localMongoServer: MongoMemoryServerType | null = null;
let shutdownRegistered = false;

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

function registerLocalShutdownHook(): void {
  if (shutdownRegistered) return;
  shutdownRegistered = true;

  const stopLocalMongo = async () => {
    if (!localMongoServer) return;
    try {
      await mongoose.disconnect();
      await localMongoServer.stop();
      localMongoServer = null;
    } catch {
      // Ignore cleanup errors during shutdown
    }
  };

  process.once('SIGINT', () => {
    void stopLocalMongo().finally(() => process.exit(0));
  });
  process.once('SIGTERM', () => {
    void stopLocalMongo().finally(() => process.exit(0));
  });
}

async function startLocalMongoFallback(): Promise<boolean> {
  const dbPath = path.resolve(process.cwd(), '.local-db');
  fs.mkdirSync(dbPath, { recursive: true });
  const binaryConfig =
    process.platform === 'win32' ? { version: '6.0.14' } : { version: '7.0.14' };

  try {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    try {
      localMongoServer = await MongoMemoryServer.create({
        binary: binaryConfig,
        instance: {
          dbPath,
          storageEngine: 'wiredTiger',
          launchTimeout: 30000,
        },
      });
      registerLocalShutdownHook();
      await mongoose.connect(localMongoServer.getUri(), {
        dbName: 'am-boost-service',
      });
      console.log('Connected to local persistent MongoDB fallback (.local-db)');
      return true;
    } catch (persistentErr) {
      console.warn(
        'Persistent local MongoDB start failed, retrying ephemeral local MongoDB:',
        (persistentErr as Error).message
      );
      localMongoServer = await MongoMemoryServer.create({
        binary: binaryConfig,
        instance: {
          launchTimeout: 30000,
        },
      });
      registerLocalShutdownHook();
      await mongoose.connect(localMongoServer.getUri(), {
        dbName: 'am-boost-service',
      });
      console.log('Connected to local ephemeral MongoDB fallback');
      return true;
    }
  } catch (fallbackErr) {
    console.error(
      'Local MongoDB fallback failed:',
      (fallbackErr as Error).message
    );
    return false;
  }
}

export async function connectDB(): Promise<boolean> {
  const mongoUri = process.env.MONGODB_URI?.trim();

  registerConnectionListeners();

  if (mongoUri) {
    try {
      await mongoose.connect(mongoUri, {
        serverSelectionTimeoutMS: 5000,
      });
      return true;
    } catch (err) {
      console.warn(
        'Primary MONGODB_URI connection failed:',
        (err as Error).message
      );
      console.warn('Starting local MongoDB fallback so login and app data work...');
      await mongoose.disconnect().catch(() => {});
    }
  } else {
    console.warn('MONGODB_URI is not set in .env. Starting local MongoDB fallback...');
  }

  return startLocalMongoFallback();
}

export default connectDB;
