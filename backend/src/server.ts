import http from 'http';
import { config } from '@config/index';
import { createApp } from './app';
import { connectDatabase, disconnectDatabase } from '@infrastructure/database/connection';
import { connectRedis, disconnectRedis } from '@infrastructure/redis/client';
import { initSocketServer } from '@infrastructure/socket/socketServer';
import { logger } from '@infrastructure/logger/winston.logger';

const app = createApp();
const server = http.createServer(app);

async function bootstrap(): Promise<void> {
  try {
    await connectDatabase();
    await connectRedis();

    if (process.env.NODE_ENV !== 'test') {
      initSocketServer(server);
    }

    server.on('error', (error: NodeJS.ErrnoException) => {
      if (error.code === 'EADDRINUSE') {
        logger.error(`Port ${config.PORT} is already in use`, {
          hint:
            'On macOS, AirPlay Receiver often uses port 5000 — set PORT=5001 in backend/.env, or disable AirPlay in System Settings → AirDrop & Handoff.',
        });
        process.exit(1);
        return;
      }
      logger.error('Server listen failed', { error: error.message });
      process.exit(1);
    });

    server.listen(config.PORT, () => {
      logger.info(`${config.APP_NAME} started`, {
        port: config.PORT,
        environment: config.NODE_ENV,
        apiPrefix: `/api/${config.API_VERSION}`,
      });
    });
  } catch (error) {
    logger.error('Failed to start server', { error: (error as Error).message });
    process.exit(1);
  }
}

async function shutdown(signal: string): Promise<void> {
  logger.info(`${signal} received, shutting down gracefully`);

  server.close(async () => {
    try {
      await disconnectRedis();
      await disconnectDatabase();
      logger.info('Server shut down complete');
      process.exit(0);
    } catch (error) {
      logger.error('Error during shutdown', { error: (error as Error).message });
      process.exit(1);
    }
  });

  setTimeout(() => {
    logger.error('Forced shutdown after timeout');
    process.exit(1);
  }, 10000);
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled rejection', { reason });
});

process.on('uncaughtException', (error) => {
  logger.error('Uncaught exception', { error: error.message, stack: error.stack });
  process.exit(1);
});

bootstrap();

export { app, server };
