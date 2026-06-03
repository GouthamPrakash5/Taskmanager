import { apiRequest } from '@/shared/lib/apiClient';

export interface Ticket {
  id: string;
  ticketNumber: string;
  title: string;
  description?: string;
  status: string;
  priority: string;
  category?: string;
  projectId: string;
}

export const ticketsApi = {
  list: (all: boolean) => apiRequest<Ticket[]>(all ? '/tickets' : '/tickets/my'),
  getById: (id: string) => apiRequest<Ticket>(`/tickets/${id}`),
  create: (payload: { title: string; projectId: string; category?: string; priority?: string; description?: string }) =>
    apiRequest<Ticket>('/tickets', { method: 'POST', body: JSON.stringify(payload) }),
};
