import { getRedisClient, isRedisConnected } from '@infrastructure/redis/client';
import { parseDurationToMs } from '@shared/utils/dateUtils';
import { jwtConfig } from '@config/jwt';

export interface SessionData {
  userId: string;
  organizationId: string;
  deviceId: string;
  userAgent: string;
  ipAddress: string;
  createdAt: string;
}

export interface SessionInfo extends SessionData {
  sessionId: string;
}

const REFRESH_PREFIX = 'refresh:';
const SESSIONS_PREFIX = 'sessions:';

class MemorySessionStore {
  private refreshTokens = new Map<string, { data: SessionData; expiresAt: number }>();
  private userSessions = new Map<string, Map<string, SessionData>>();

  set(jti: string, data: SessionData, ttlMs: number): void {
    this.refreshTokens.set(jti, { data, expiresAt: Date.now() + ttlMs });

    if (!this.userSessions.has(data.userId)) {
      this.userSessions.set(data.userId, new Map());
    }
    this.userSessions.get(data.userId)!.set(jti, data);
  }

  get(jti: string): SessionData | null {
    const entry = this.refreshTokens.get(jti);
    if (!entry || entry.expiresAt < Date.now()) {
      this.refreshTokens.delete(jti);
      return null;
    }
    return entry.data;
  }

  delete(jti: string, userId: string): void {
    this.refreshTokens.delete(jti);
    this.userSessions.get(userId)?.delete(jti);
  }

  deleteAll(userId: string): void {
    const sessions = this.userSessions.get(userId);
    if (sessions) {
      for (const jti of sessions.keys()) {
        this.refreshTokens.delete(jti);
      }
      this.userSessions.delete(userId);
    }
  }

  list(userId: string): SessionInfo[] {
    const sessions = this.userSessions.get(userId);
    if (!sessions) return [];

    return Array.from(sessions.entries()).map(([sessionId, data]) => ({
      sessionId,
      ...data,
    }));
  }
}

export class SessionService {
  private refreshTtlMs = parseDurationToMs(jwtConfig.refreshExpiresIn);
  private memoryStore = new MemorySessionStore();

  private useMemory(): boolean {
    return !isRedisConnected();
  }

  private refreshKey(jti: string): string {
    return `${REFRESH_PREFIX}${jti}`;
  }

  private sessionsKey(userId: string): string {
    return `${SESSIONS_PREFIX}${userId}`;
  }

  async storeRefreshToken(
    jti: string,
    userId: string,
    organizationId: string,
    deviceId: string,
    userAgent: string,
    ipAddress: string,
  ): Promise<void> {
    const sessionData: SessionData = {
      userId,
      organizationId,
      deviceId,
      userAgent,
      ipAddress,
      createdAt: new Date().toISOString(),
    };

    if (this.useMemory()) {
      this.memoryStore.set(jti, sessionData, this.refreshTtlMs);
      return;
    }

    const client = getRedisClient();
    const ttlSeconds = Math.floor(this.refreshTtlMs / 1000);

    await client.setEx(this.refreshKey(jti), ttlSeconds, JSON.stringify(sessionData));
    await client.hSet(this.sessionsKey(userId), jti, JSON.stringify(sessionData));
    await client.expire(this.sessionsKey(userId), ttlSeconds);
  }

  async getRefreshSession(jti: string): Promise<SessionData | null> {
    if (this.useMemory()) {
      return this.memoryStore.get(jti);
    }

    const client = getRedisClient();
    const data = await client.get(this.refreshKey(jti));
    return data ? (JSON.parse(data) as SessionData) : null;
  }

  async revokeRefreshToken(jti: string, userId: string): Promise<void> {
    if (this.useMemory()) {
      this.memoryStore.delete(jti, userId);
      return;
    }

    const client = getRedisClient();
    await client.del(this.refreshKey(jti));
    await client.hDel(this.sessionsKey(userId), jti);
  }

  async revokeAllSessions(userId: string): Promise<void> {
    if (this.useMemory()) {
      this.memoryStore.deleteAll(userId);
      return;
    }

    const client = getRedisClient();
    const sessions = await client.hGetAll(this.sessionsKey(userId));

    const pipeline = client.multi();
    for (const jti of Object.keys(sessions)) {
      pipeline.del(this.refreshKey(jti));
    }
    pipeline.del(this.sessionsKey(userId));
    await pipeline.exec();
  }

  async listSessions(userId: string): Promise<SessionInfo[]> {
    if (this.useMemory()) {
      return this.memoryStore.list(userId);
    }

    const client = getRedisClient();
    const sessions = await client.hGetAll(this.sessionsKey(userId));

    return Object.entries(sessions).map(([sessionId, data]) => ({
      sessionId,
      ...(JSON.parse(data) as SessionData),
    }));
  }

  async isRefreshTokenValid(jti: string): Promise<boolean> {
    const session = await this.getRefreshSession(jti);
    return session !== null;
  }
}

export const sessionService = new SessionService();
