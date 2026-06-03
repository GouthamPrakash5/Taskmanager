import type { APIRequestContext } from '@playwright/test';
import { PASSWORD_VALID, uniqueEmail } from './rtm';

const API_BASE = process.env.PLAYWRIGHT_API_URL ?? 'http://127.0.0.1:5001/api/v1';

export interface ApiEnvelope<T = unknown> {
  success: boolean;
  data?: T;
  error?: { code?: string; message?: string; details?: { field?: string; message: string }[] };
}

export interface AuthSession {
  accessToken: string;
  user: { id: string; email: string; roleSlug: string; organizationId: string; permissions: string[] };
  organization: { id: string; name: string; slug: string };
}

export class ApiClient {
  constructor(private readonly request: APIRequestContext) {}

  private url(path: string): string {
    return `${API_BASE}${path.startsWith('/') ? path : `/${path}`}`;
  }

  async json<T>(
    method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
    path: string,
    options: { token?: string; body?: unknown; expectStatus?: number } = {},
  ): Promise<{ status: number; body: ApiEnvelope<T> }> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'X-Playwright-Test': '1',
    };
    if (options.token) headers.Authorization = `Bearer ${options.token}`;

    const res = await this.request.fetch(this.url(path), {
      method,
      headers,
      data: options.body !== undefined ? options.body : undefined,
    });

    const body = (await res.json()) as ApiEnvelope<T>;
    if (options.expectStatus !== undefined) {
      if (res.status() !== options.expectStatus) {
        throw new Error(
          `${method} ${path} expected ${options.expectStatus} got ${res.status()}: ${JSON.stringify(body)}`,
        );
      }
    }
    return { status: res.status(), body };
  }

  async registerAdmin(overrides: Partial<{ organizationName: string; email: string }> = {}): Promise<AuthSession> {
    const email = overrides.email ?? uniqueEmail('admin');
    const { status, body } = await this.json<AuthSession & { accessToken: string }>('POST', '/auth/register', {
      body: {
        organizationName: overrides.organizationName ?? `RTM Org ${Date.now()}`,
        firstName: 'RTM',
        lastName: 'Admin',
        email,
        password: PASSWORD_VALID,
      },
    });

    if (status !== 201 || !body.success || !body.data) {
      throw new Error(`register failed: ${status} ${JSON.stringify(body)}`);
    }

    const data = body.data as AuthSession & { accessToken: string };
    return {
      accessToken: data.accessToken,
      user: data.user,
      organization: data.organization,
    };
  }

  async login(email: string, password: string): Promise<AuthSession> {
    const { status, body } = await this.json<AuthSession & { accessToken: string }>('POST', '/auth/login', {
      body: { email, password },
    });
    if (status !== 200 || !body.success || !body.data) {
      throw new Error(`login failed: ${status} ${JSON.stringify(body)}`);
    }
    const data = body.data as AuthSession & { accessToken: string };
    return { accessToken: data.accessToken, user: data.user, organization: data.organization };
  }

  health(): Promise<{ status: number }> {
    return this.request.get(`${API_BASE.replace('/api/v1', '')}/health`).then((r) => ({ status: r.status() }));
  }
}

export function getApiBase(): string {
  return API_BASE;
}
