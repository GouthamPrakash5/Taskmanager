import { Request, Response, NextFunction } from 'express';
import { AppError } from '@shared/errors/AppError';
import { ErrorCodes } from '@shared/constants/errorCodes';
import { isProduction } from '@config/index';
import { logger } from '@infrastructure/logger/winston.logger';

export function notFoundHandler(req: Request, _res: Response, next: NextFunction): void {
  next(new AppError(`Route ${req.method} ${req.originalUrl} not found`, 404, ErrorCodes.NOT_FOUND));
}

export function errorHandler(
  err: Error,
  req: Request,
  res: Response,
  _next: NextFunction,
): Response {
  if (err instanceof AppError) {
    if (!err.isOperational) {
      logger.error('Non-operational error', {
        error: err.message,
        stack: err.stack,
        requestId: req.requestId,
      });
    }

    return res.status(err.statusCode).json({
      success: false,
      error: {
        code: err.code,
        message: err.message,
        ...(err.details && { details: err.details }),
      },
    });
  }

  logger.error('Unhandled error', {
    error: err.message,
    stack: err.stack,
    requestId: req.requestId,
    path: req.path,
    method: req.method,
  });

  return res.status(500).json({
    success: false,
    error: {
      code: ErrorCodes.INTERNAL_ERROR,
      message: isProduction ? 'Internal server error' : err.message,
      ...(!isProduction && { stack: err.stack }),
    },
  });
}
