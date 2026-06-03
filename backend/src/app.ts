import express, { Application } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import { config, apiPrefix } from '@config/index';
import { requestIdMiddleware } from '@shared/middleware/requestId.middleware';
import { sanitizeMiddleware } from '@shared/middleware/sanitize.middleware';
import { globalRateLimiter } from '@shared/middleware/rateLimiter.middleware';
import { errorHandler, notFoundHandler } from '@shared/middleware/errorHandler.middleware';
import { auditMiddleware } from '@shared/middleware/audit.middleware';
import healthRoutes from '@modules/health/presentation/routes/health.routes';
import authRoutes from '@modules/auth/presentation/routes/auth.routes';
import apiRoutes from './app/routes';
import { logger } from '@infrastructure/logger/winston.logger';

export function createApp(): Application {
  const app = express();

  app.set('trust proxy', 1);

  app.use(helmet());
  app.use(
    cors({
      origin: config.CORS_ORIGINS,
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-Id', 'X-CSRF-Token'],
    }),
  );
  app.use(compression());
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));
  app.use(cookieParser());
  app.use(requestIdMiddleware);
  app.use(...sanitizeMiddleware);
  app.use(globalRateLimiter);
  app.use(auditMiddleware);

  app.use((req, _res, next) => {
    logger.http(`${req.method} ${req.originalUrl}`, {
      requestId: req.requestId,
      ip: req.ip,
    });
    next();
  });

  app.use(healthRoutes);

  app.use(`${apiPrefix}/auth`, authRoutes);
  app.use(apiPrefix, apiRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
