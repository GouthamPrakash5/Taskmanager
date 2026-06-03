import { apiRequest } from '@/shared/lib/apiClient';

export interface Task {
  id: string;
  taskId: string;
  title: string;
  description?: string;
  status: string;
  priority: string;
  projectId: string;
  assigneeId?: string | null;
  dueDate?: string | null;
  estimateHours?: number;
  loggedHours?: number;
}

export interface TaskComment {
  id: string;
  body: string;
  createdAt: string;
}

export interface TaskHistoryEntry {
  id: string;
  action: string;
  field: string;
  oldValue: unknown;
  newValue: unknown;
  createdAt: string;
}

export const tasksApi = {
  list: (all: boolean) => apiRequest<Task[]>(all ? '/tasks' : '/tasks/my'),
  getById: (id: string) => apiRequest<Task>(`/tasks/${id}`),
  create: (payload: {
    title: string;
    projectId: string;
    description?: string;
    priority?: string;
    assigneeId?: string;
    dueDate?: string;
  }) => apiRequest<Task>('/tasks', { method: 'POST', body: JSON.stringify(payload) }),
  updateStatus: (id: string, status: string) =>
    apiRequest<Task>(`/tasks/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  comments: (id: string) => apiRequest<TaskComment[]>(`/tasks/${id}/comments`),
  addComment: (id: string, body: string) =>
    apiRequest<TaskComment>(`/tasks/${id}/comments`, { method: 'POST', body: JSON.stringify({ body }) }),
  history: (id: string) => apiRequest<TaskHistoryEntry[]>(`/tasks/${id}/history`),
  timeLogs: (id: string) =>
    apiRequest<{ timeLogs: { id: string; hours: number; description: string; loggedAt: string }[]; totalHours: number }>(
      `/tasks/${id}/time-logs`,
    ),
  logTime: (id: string, hours: number, description?: string) =>
    apiRequest(`/tasks/${id}/time-logs`, { method: 'POST', body: JSON.stringify({ hours, description }) }),
};
