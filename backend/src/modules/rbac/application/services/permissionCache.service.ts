import { getRedisClient, isRedisConnected } from '@infrastructure/redis/client';
import { logger } from '@infrastructure/logger/winston.logger';

const CACHE_TTL_SECONDS = 300;
const CACHE_PREFIX = 'permissions:';

class MemoryPermissionCache {
  private store = new Map<string, { permissions: string[]; expiresAt: number }>();

  get(key: string): string[] | null {
    const entry = this.store.get(key);
    if (!entry || entry.expiresAt < Date.now()) {
      this.store.delete(key);
      return null;
    }
    return entry.permissions;
  }

  set(key: string, permissions: string[], ttlMs: number): void {
    this.store.set(key, { permissions, expiresAt: Date.now() + ttlMs });
  }

  delete(key: string): void {
    this.store.delete(key);
  }

  deleteByPattern(prefix: string): void {
    for (const key of this.store.keys()) {
      if (key.startsWith(prefix)) {
        this.store.delete(key);
      }
    }
  }
}

export class PermissionCacheService {
  private memoryCache = new MemoryPermissionCache();
  private ttlMs = CACHE_TTL_SECONDS * 1000;

  private cacheKey(organizationId: string, userId: string): string {
    return `${CACHE_PREFIX}${organizationId}:${userId}`;
  }

  private useMemory(): boolean {
    return !isRedisConnected();
  }

  async get(organizationId: string, userId: string): Promise<string[] | null> {
    const key = this.cacheKey(organizationId, userId);

    if (this.useMemory()) {
      return this.memoryCache.get(key);
    }

    try {
      const client = getRedisClient();
      const data = await client.get(key);
      return data ? (JSON.parse(data) as string[]) : null;
    } catch (error) {
      logger.warn('Permission cache get failed', { error: (error as Error).message });
      return null;
    }
  }

  async set(organizationId: string, userId: string, permissions: string[]): Promise<void> {
    const key = this.cacheKey(organizationId, userId);

    if (this.useMemory()) {
      this.memoryCache.set(key, permissions, this.ttlMs);
      return;
    }

    try {
      const client = getRedisClient();
      await client.setEx(key, CACHE_TTL_SECONDS, JSON.stringify(permissions));
    } catch (error) {
      logger.warn('Permission cache set failed', { error: (error as Error).message });
    }
  }

  async invalidateUser(organizationId: string, userId: string): Promise<void> {
    const key = this.cacheKey(organizationId, userId);

    if (this.useMemory()) {
      this.memoryCache.delete(key);
      return;
    }

    try {
      const client = getRedisClient();
      await client.del(key);
    } catch (error) {
      logger.warn('Permission cache invalidate failed', { error: (error as Error).message });
    }
  }

  async invalidateOrganization(organizationId: string): Promise<void> {
    const pattern = `${CACHE_PREFIX}${organizationId}:*`;

    if (this.useMemory()) {
      this.memoryCache.deleteByPattern(`${CACHE_PREFIX}${organizationId}:`);
      return;
    }

    try {
      const client = getRedisClient();
      const keys = await client.keys(pattern);
      if (keys.length > 0) {
        await client.del(keys);
      }
    } catch (error) {
      logger.warn('Permission cache org invalidate failed', { error: (error as Error).message });
    }
  }
}

export const permissionCacheService = new PermissionCacheService();
