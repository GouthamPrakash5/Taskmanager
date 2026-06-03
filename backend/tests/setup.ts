import { MongoMemoryServer } from 'mongodb-memory-server';
import { connectDatabase, disconnectDatabase } from '../src/infrastructure/database/connection';
import { connectRedis, disconnectRedis } from '../src/infrastructure/redis/client';

let mongoServer: MongoMemoryServer;

async function tryConnectRedis(timeoutMs = 3000): Promise<void> {
  try {
    await Promise.race([
      connectRedis(),
      new Promise<void>((_, reject) => {
        setTimeout(() => reject(new Error('Redis connection timeout')), timeoutMs);
      }),
    ]);
  } catch {
    await disconnectRedis();
  }
}

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await connectDatabase(mongoServer.getUri());
  await tryConnectRedis();
}, 120000);

afterAll(async () => {
  await disconnectRedis();
  await disconnectDatabase();
  if (mongoServer) {
    await mongoServer.stop();
  }
}, 30000);
