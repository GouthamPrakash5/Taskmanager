import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ticketsApi } from '@/features/tickets/api/ticketsApi';
import { ROUTES } from '@/shared/constants/routes';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/Card';

export function TicketDetailPage() {
  const { id } = useParams<{ id: string }>();

  const { data: ticket, isLoading } = useQuery({
    queryKey: ['ticket', id],
    queryFn: () => ticketsApi.getById(id!),
    enabled: !!id,
  });

  if (isLoading || !ticket) return <p className="text-slate-500">Loading ticket…</p>;

  return (
    <div className="space-y-6">
      <Link to={ROUTES.TICKETS} className="text-sm text-indigo-600 hover:underline">
        ← Tickets
      </Link>
      <Card>
        <CardHeader>
          <p className="font-mono text-xs text-slate-500">{ticket.ticketNumber}</p>
          <CardTitle>{ticket.title}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-slate-600">
          <p>
            <span className="font-medium text-slate-800">Status:</span> <span className="capitalize">{ticket.status}</span>
          </p>
          <p>
            <span className="font-medium text-slate-800">Priority:</span> <span className="capitalize">{ticket.priority}</span>
          </p>
          {ticket.description && (
            <p>
              <span className="font-medium text-slate-800">Description:</span> {ticket.description}
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
