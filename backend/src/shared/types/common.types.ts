import { Request } from 'express';

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  meta?: PaginationMeta;
  message?: string;
}

export interface ApiErrorDetail {
  field?: string;
  message: string;
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: ApiErrorDetail[];
  };
}

export interface AuthenticatedUser {
  id: string;
  email: string;
  organizationId: string;
  roleSlug: string;
  permissions: string[];
  firstName: string;
  lastName: string;
}

export interface PaginationQuery {
  page: number;
  limit: number;
  sort?: string;
  search?: string;
}

export interface JwtPayload {
  sub: string;
  email: string;
  organizationId: string;
  roleSlug: string;
  permissions: string[];
  type: 'access' | 'refresh';
  jti?: string;
}

declare global {
  namespace Express {
    interface Request {
      requestId?: string;
      user?: AuthenticatedUser;
      pagination?: PaginationQuery;
    }
  }
}

export type TypedRequest<TBody = unknown, TQuery = unknown> = Request & {
  body: TBody;
  query: TQuery & Request['query'];
};
