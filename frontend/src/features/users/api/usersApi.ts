import { apiRequest } from '@/shared/lib/apiClient';

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  fullName?: string;
  roleSlug: string;
  roleId?: string;
  isActive: boolean;
  phone?: string | null;
  departmentId?: string | null;
  teamId?: string | null;
}

export interface Role {
  id: string;
  name: string;
  slug: string;
  isSystem: boolean;
}

export interface CreateUserPayload {
  email: string;
  firstName: string;
  lastName: string;
  roleId: string;
  password?: string;
  phone?: string;
  sendWelcomeEmail?: boolean;
}

export interface CreateUserResult {
  user: User;
  temporaryPassword?: string;
}

export interface UpdateUserPayload {
  firstName?: string;
  lastName?: string;
  phone?: string | null;
}

export const usersApi = {
  list: (params?: { search?: string }) => {
    const q = params?.search ? `?search=${encodeURIComponent(params.search)}` : '';
    return apiRequest<User[]>(`/users${q}`);
  },

  getById: (id: string) => apiRequest<User>(`/users/${id}`),

  create: (payload: CreateUserPayload) =>
    apiRequest<CreateUserResult>('/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  update: (id: string, payload: UpdateUserPayload) =>
    apiRequest<User>(`/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  assignRole: (id: string, roleId: string) =>
    apiRequest<User>(`/users/${id}/role`, {
      method: 'PUT',
      body: JSON.stringify({ roleId }),
    }),

  setActive: (id: string, isActive: boolean) =>
    apiRequest<User>(`/users/${id}/disable`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive }),
    }),

  listRoles: () => apiRequest<Role[]>('/roles'),
};
