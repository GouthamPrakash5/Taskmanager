import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@/app/store/authStore';
import { ticketsApi } from '@/features/tickets/api/ticketsApi';
import { ROUTES } from '@/shared/constants/routes';
import { Button } from '@/shared/components/ui/Button';
import { Card, CardContent } from '@/shared/components/ui/Card';

export function TicketsPage() {
  const hasReadAll = useAuthStore((s) => s.hasPermission('tickets:read:all'));
  const canCreate = useAuthStore((s) => s.hasPermission('tickets:create'));

  const { data, isLoading } = useQuery({
    queryKey: ['tickets'],
    queryFn: () => ticketsApi.list(hasReadAll),
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Tickets</h2>
        {canCreate && (
          <Link to={ROUTES.TICKETS_NEW}>
            <Button size="sm">Raise ticket</Button>
          </Link>
        )}
      </div>

      {isLoading ? (
        <p className="text-slate-500">Loading…</p>
      ) : (
        <div className="space-y-2">
          {(data ?? []).map((t) => (
            <Card key={t.id}>
              <CardContent className="flex items-center justify-between py-4">
                <div>
                  <span className="font-mono text-xs text-slate-500">{t.ticketNumber}</span>
                  <Link to={`${ROUTES.TICKETS}/${t.id}`} className="block font-medium text-indigo-600 hover:underline">
                    {t.title}
                  </Link>
                </div>
                <div className="text-right text-sm capitalize text-slate-500">
                  {t.status} · {t.priority}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
