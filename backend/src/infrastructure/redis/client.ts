import { createClient, RedisClientType } from 'redis';
import { redisConfig } from '@config/redis';
import { isProduction } from '@config/index';
import { logger } from '@infrastructure/logger/winston.logger';

let redisClient: RedisClientType | null = null;

function formatRedisError(err: unknown): string {
  if (err instanceof Error && err.message) {
    return err.message;
  }
  if (err && typeof err === 'object' && 'code' in err) {
    return String((err as { code: string }).code);
  }
  return String(err);
}

export async function connectRedis(): Promise<RedisClientType | null> {
  if (redisClient?.isOpen) {
    return redisClient;
  }

  redisClient = createClient({
    socket: {
      host: redisConfig.host,
      port: redisConfig.port,
      connectTimeout: 5000,
      ...(redisConfig.tls ? { tls: true } : {}),
      reconnectStrategy: false,
    },
    password: redisConfig.password,
  });

  redisClient.on('error', (err) => {
    if (redisClient?.isOpen) {
      logger.error('Redis client error', { error: formatRedisError(err) });
    }
  });

  try {
    await redisClient.connect();
    logger.info('Redis connected', { host: redisConfig.host, port: redisConfig.port });
    return redisClient;
  } catch (err) {
    try {
      await redisClient.disconnect();
    } catch {
      // Client may never have opened
    }
    redisClient = null;

    const message = formatRedisError(err);
    const hint =
      message ||
      `Cannot reach Redis at ${redisConfig.host}:${redisConfig.port} (start with: docker compose up -d redis)`;

    if (isProduction) {
      throw new Error(`Redis connection failed: ${hint}`);
    }

    logger.warn('Redis unavailable — using in-memory fallbacks for sessions and cache', {
      error: hint,
    });
    return null;
  }
}

export function getRedisClient(): RedisClientType {
  if (!redisClient?.isOpen) {
    throw new Error('Redis client is not connected');
  }
  return redisClient;
}

export async function disconnectRedis(): Promise<void> {
  if (!redisClient) {
    return;
  }

  const client = redisClient;
  redisClient = null;

  try {
    if (client.isOpen) {
      await client.quit();
      logger.info('Redis disconnected gracefully');
    }
  } catch {
    // Client may already be closed during failed connection attempts
  }
}

export function isRedisConnected(): boolean {
  return redisClient?.isOpen ?? false;
}

export async function pingRedis(): Promise<boolean> {
  try {
    if (!redisClient?.isOpen) {
      return false;
    }
    const result = await redisClient.ping();
    return result === 'PONG';
  } catch {
    return false;
  }
}
