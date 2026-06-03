import mongoSanitize from 'express-mongo-sanitize';
import { Request, Response, NextFunction } from 'express';

export const sanitizeMiddleware = [
  mongoSanitize({ replaceWith: '_' }),
  (_req: Request, _res: Response, next: NextFunction) => {
    next();
  },
];

export function stripHtmlTags(input: string): string {
  return input.replace(/<[^>]*>/g, '');
}

export function sanitizeString(input: string): string {
  return stripHtmlTags(input).trim();
}
