export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  meta?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface AuthUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  fullName: string;
  roleSlug: string;
  organizationId: string;
  permissions: string[];
  avatar: string | null;
}

export interface Organization {
  id: string;
  name: string;
  slug: string;
  plan: string;
}

export interface LoginResponse {
  user: AuthUser;
  organization: Organization;
  accessToken: string;
  expiresIn: number;
}
