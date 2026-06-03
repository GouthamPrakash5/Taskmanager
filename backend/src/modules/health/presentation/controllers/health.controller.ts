import { Request, Response } from 'express';
import { config } from '@config/index';
import { isDatabaseConnected } from '@infrastructure/database/connection';
import { isRedisConnected, pingRedis } from '@infrastructure/redis/client';
import { sendSuccess } from '@shared/utils/apiResponse';

export class HealthController {
  health(_req: Request, res: Response): Response {
    return sendSuccess(res, {
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      environment: config.NODE_ENV,
      version: config.API_VERSION,
    });
  }

  async ready(_req: Request, res: Response): Promise<Response> {
    const mongoReady = isDatabaseConnected();
    const redisReady = isRedisConnected() ? await pingRedis() : false;

    const checks = {
      mongodb: mongoReady ? 'connected' : 'disconnected',
      redis: redisReady ? 'connected' : 'disconnected',
    };

    const isReady = mongoReady && redisReady;

    return res.status(isReady ? 200 : 503).json({
      success: isReady,
      data: {
        status: isReady ? 'ready' : 'not_ready',
        checks,
        timestamp: new Date().toISOString(),
      },
    });
  }
}

export const healthController = new HealthController();
