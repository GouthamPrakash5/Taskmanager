import type { ApiResponse } from '@/shared/types/api.types';
import { useAuthStore } from '@/app/store/authStore';

const API_BASE = import.meta.env.VITE_API_URL ?? '/api/v1';

export class ApiError extends Error {
  status: number;
  errors?: { field: string; message: string }[];

  constructor(message: string, status: number, errors?: { field: string; message: string }[]) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors;
  }
}

async function refreshAccessToken(): Promise<string | null> {
  try {
    const res = await fetch(`${API_BASE}/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
    });
    if (!res.ok) return null;
    const json = (await res.json()) as ApiResponse<{ accessToken: string }>;
    return json.data.accessToken;
  } catch {
    return null;
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  retry = true,
): Promise<T> {
  const { accessToken, setAuth, clearAuth, user, organization } = useAuthStore.getState();

  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (accessToken) {
    headers.set('Authorization', `Bearer ${accessToken}`);
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    credentials: 'include',
  });

  if (res.status === 401 && retry && user) {
    const newToken = await refreshAccessToken();
    if (newToken) {
      setAuth({ accessToken: newToken, user, organization: organization! });
      return apiRequest<T>(path, options, false);
    }
    clearAuth();
    window.location.href = '/login';
    throw new ApiError('Session expired', 401);
  }

  if (res.status === 204) {
    return undefined as T;
  }

  const json = (await res.json()) as ApiResponse<T> & {
    error?: { message?: string; details?: { field?: string; message: string }[] };
    errors?: { field: string; message: string }[];
  };

  if (!res.ok || !json.success) {
    const details =
      json.error?.details?.map((d) => ({
        field: d.field ?? '',
        message: d.message,
      })) ?? json.errors;

    const message =
      details?.map((d) => d.message).join('. ') ||
      json.error?.message ||
      json.message ||
      'Request failed';

    throw new ApiError(message, res.status, details);
  }

  return json.data;
}
