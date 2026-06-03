import {
  parsePaginationQuery,
  buildPaginationMeta,
  getSkip,
  parseSort,
} from '../../src/shared/utils/pagination';

describe('Pagination Utils', () => {
  describe('parsePaginationQuery', () => {
    it('should parse default pagination values', () => {
      const result = parsePaginationQuery({});
      expect(result.page).toBe(1);
      expect(result.limit).toBe(20);
    });

    it('should parse custom page and limit', () => {
      const result = parsePaginationQuery({ page: '2', limit: '50' });
      expect(result.page).toBe(2);
      expect(result.limit).toBe(50);
    });

    it('should cap limit at 100', () => {
      const result = parsePaginationQuery({ limit: '500' });
      expect(result.limit).toBe(100);
    });

    it('should enforce minimum page of 1', () => {
      const result = parsePaginationQuery({ page: '-5' });
      expect(result.page).toBe(1);
    });

    it('should parse sort and search', () => {
      const result = parsePaginationQuery({ sort: '-createdAt', search: '  test  ' });
      expect(result.sort).toBe('-createdAt');
      expect(result.search).toBe('test');
    });
  });

  describe('buildPaginationMeta', () => {
    it('should build correct pagination metadata', () => {
      const meta = buildPaginationMeta(95, 2, 20);
      expect(meta).toEqual({
        page: 2,
        limit: 20,
        total: 95,
        totalPages: 5,
        hasNextPage: true,
        hasPrevPage: true,
      });
    });

    it('should handle empty results', () => {
      const meta = buildPaginationMeta(0, 1, 20);
      expect(meta.totalPages).toBe(1);
      expect(meta.hasNextPage).toBe(false);
    });
  });

  describe('getSkip', () => {
    it('should calculate skip value', () => {
      expect(getSkip(1, 20)).toBe(0);
      expect(getSkip(3, 20)).toBe(40);
    });
  });

  describe('parseSort', () => {
    it('should parse ascending sort', () => {
      expect(parseSort('name')).toEqual({ name: 1 });
    });

    it('should parse descending sort', () => {
      expect(parseSort('-createdAt')).toEqual({ createdAt: -1 });
    });

    it('should use default sort', () => {
      expect(parseSort(undefined, '-updatedAt')).toEqual({ updatedAt: -1 });
    });
  });
});
