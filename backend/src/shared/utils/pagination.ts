import { PaginationMeta, PaginationQuery } from '@shared/types/common.types';

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

export function parsePaginationQuery(query: Record<string, unknown>): PaginationQuery {
  const page = Math.max(1, parseInt(String(query.page ?? DEFAULT_PAGE), 10) || DEFAULT_PAGE);
  const limit = Math.min(
    MAX_LIMIT,
    Math.max(1, parseInt(String(query.limit ?? DEFAULT_LIMIT), 10) || DEFAULT_LIMIT),
  );
  const sort = query.sort ? String(query.sort) : undefined;
  const search = query.search ? String(query.search).trim() : undefined;

  return { page, limit, sort, search };
}

export function buildPaginationMeta(total: number, page: number, limit: number): PaginationMeta {
  const totalPages = Math.ceil(total / limit) || 1;

  return {
    page,
    limit,
    total,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
  };
}

export function getSkip(page: number, limit: number): number {
  return (page - 1) * limit;
}

export function parseSort(sort?: string, defaultSort: string = '-createdAt'): Record<string, 1 | -1> {
  const sortField = sort ?? defaultSort;
  const descending = sortField.startsWith('-');
  const field = descending ? sortField.slice(1) : sortField;

  return { [field]: descending ? -1 : 1 };
}
