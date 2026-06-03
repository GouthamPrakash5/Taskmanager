import { Response } from 'express';
import { ApiSuccessResponse, PaginationMeta } from '@shared/types/common.types';

export function sendSuccess<T>(
  res: Response,
  data: T,
  options?: {
    statusCode?: number;
    message?: string;
    meta?: PaginationMeta;
  },
): Response {
  const response: ApiSuccessResponse<T> = {
    success: true,
    data,
  };

  if (options?.message) {
    response.message = options.message;
  }

  if (options?.meta) {
    response.meta = options.meta;
  }

  return res.status(options?.statusCode ?? 200).json(response);
}

export function sendCreated<T>(res: Response, data: T, message?: string): Response {
  return sendSuccess(res, data, { statusCode: 201, message });
}

export function sendNoContent(res: Response): Response {
  return res.status(204).send();
}
