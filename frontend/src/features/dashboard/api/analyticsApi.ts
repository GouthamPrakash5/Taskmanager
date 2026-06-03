import { apiRequest } from '@/shared/lib/apiClient';

export interface DashboardKpis {
  totalUsers?: number;
  activeProjects?: number;
  openTasks?: number;
  openTickets?: number;
  attendanceRate?: number;
  pendingLeaves?: number;
  totalEmployees?: number;
  presentToday?: number;
  myOpenTasks?: number;
  myOpenTickets?: number;
  myProjects?: number;
  teamOpenTasks?: number;
  myTickets?: number;
}

export interface AdminDashboard {
  kpis: DashboardKpis;
  charts: {
    projectStatus: { status: string; count: number }[];
    taskByStatus: { status: string; count: number }[];
    ticketByPriority: { priority: string; count: number }[];
  };
}

export const analyticsApi = {
  admin: () => apiRequest<AdminDashboard>('/analytics/admin'),
  hr: () => apiRequest<{ kpis: DashboardKpis }>('/analytics/hr'),
  member: () => apiRequest<{ kpis: DashboardKpis }>('/analytics/member'),
  teamLead: () => apiRequest<{ kpis: DashboardKpis }>('/analytics/team-lead'),
  client: () => apiRequest<{ kpis: DashboardKpis }>('/analytics/client'),
};
