import { Request, Response, NextFunction } from 'express';
import rateLimit from 'express-rate-limit';
import RedisStore from 'rate-limit-redis';
import { config, isDevelopment } from '@config/index';
import { getRedisClient, isRedisConnected } from '@infrastructure/redis/client';
import { logger } from '@infrastructure/logger/winston.logger';
import { parsePaginationQuery } from '@shared/utils/pagination';

function isPlaywrightTestRequest(req: Request): boolean {
  return req.header('x-playwright-test') === '1';
}

function createRedisStore(prefix: string) {
  try {
    if (!isRedisConnected()) {
      return undefined;
    }
    const client = getRedisClient();
    return new RedisStore({
      sendCommand: (...args: string[]) => client.sendCommand(args),
      prefix: `ratelimit:${prefix}:`,
    });
  } catch {
    logger.warn('Redis unavailable for rate limiting, using memory store');
    return undefined;
  }
}

export const globalRateLimiter = rateLimit({
  windowMs: config.RATE_LIMIT_WINDOW_MS,
  max: config.RATE_LIMIT_MAX,
  skip: (req) => isPlaywrightTestRequest(req),
  standardHeaders: true,
  legacyHeaders: false,
  store: createRedisStore('global'),
  message: {
    success: false,
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many requests, please try again later',
    },
  },
});

export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isDevelopment ? 1000 : config.AUTH_RATE_LIMIT_MAX,
  skip: (req) => isPlaywrightTestRequest(req),
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  store: createRedisStore('auth'),
  message: {
    success: false,
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many authentication attempts, please try again later',
    },
  },
});

export function paginationMiddleware(req: Request, _res: Response, next: NextFunction): void {
  req.pagination = parsePaginationQuery(req.query as Record<string, unknown>);
  next();
}
