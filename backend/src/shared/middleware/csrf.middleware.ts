import { Request, Response, NextFunction } from 'express';
import { AuthenticationError } from '@shared/errors/AppError';
import { isProduction } from '@config/index';
import crypto from 'crypto';
import { ErrorCodes } from '@shared/constants/errorCodes';

const CSRF_HEADER = 'x-csrf-token';
const CSRF_COOKIE = 'csrf-token';

export function generateCsrfToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

export function setCsrfCookie(res: Response, token: string): void {
  res.cookie(CSRF_COOKIE, token, {
    httpOnly: false,
    secure: isProduction,
    sameSite: 'strict',
    maxAge: 24 * 60 * 60 * 1000,
  });
}

export function csrfProtection(req: Request, res: Response, next: NextFunction): void {
  const safeMethods = ['GET', 'HEAD', 'OPTIONS'];

  if (safeMethods.includes(req.method)) {
    const existingToken = req.cookies?.[CSRF_COOKIE];
    if (!existingToken) {
      setCsrfCookie(res, generateCsrfToken());
    }
    next();
    return;
  }

  const cookieToken = req.cookies?.[CSRF_COOKIE];
  const headerToken = req.headers[CSRF_HEADER] as string;

  if (!cookieToken || !headerToken || cookieToken !== headerToken) {
    res.status(403).json({
      success: false,
      error: {
        code: ErrorCodes.CSRF_ERROR,
        message: 'Invalid CSRF token',
      },
    });
    return;
  }

  next();
}
