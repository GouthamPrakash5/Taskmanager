import { apiRequest } from '@/shared/lib/apiClient';

export interface Project {
  id: string;
  name: string;
  description: string;
  status: string;
  teamLeadId: string;
  tags: string[];
  createdAt: string;
  members?: ProjectMember[];
}

export interface ProjectMember {
  id: string;
  userId: string;
  role: string;
  user?: { id: string; firstName: string; lastName: string; email: string };
}

export interface ProjectDashboard {
  project: Project;
  metrics: {
    totalTasks: number;
    completedTasks: number;
    openTickets: number;
    progress: number;
  };
}

export interface BacklogTask {
  id: string;
  taskId: string;
  title: string;
  status: string;
  priority: string;
}

export const projectsApi = {
  list: () => apiRequest<Project[]>('/projects'),
  getById: (id: string) => apiRequest<Project>(`/projects/${id}`),
  dashboard: (id: string) => apiRequest<ProjectDashboard>(`/projects/${id}/dashboard`),
  backlog: (id: string) => apiRequest<BacklogTask[]>(`/projects/${id}/backlog`),
  members: (id: string) => apiRequest<ProjectMember[]>(`/projects/${id}/members`),
  create: (payload: { name: string; teamLeadId: string; description?: string }) =>
    apiRequest<Project>('/projects', { method: 'POST', body: JSON.stringify(payload) }),
};
