import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { ticketsApi } from '@/features/tickets/api/ticketsApi';
import { projectsApi } from '@/features/projects/api/projectsApi';
import { ROUTES } from '@/shared/constants/routes';
import { Button } from '@/shared/components/ui/Button';
import { Input } from '@/shared/components/ui/Input';
import { Select } from '@/shared/components/ui/Select';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/Card';
import { useToast } from '@/shared/components/ui/Toast';

export function TicketCreatePage() {
  const navigate = useNavigate();
  const { show } = useToast();
  const [title, setTitle] = useState('');
  const [projectId, setProjectId] = useState('');
  const [priority, setPriority] = useState('medium');

  const { data: projects } = useQuery({ queryKey: ['projects'], queryFn: projectsApi.list });

  const mutation = useMutation({
    mutationFn: () => ticketsApi.create({ title, projectId, category: 'support', priority }),
    onSuccess: (ticket) => {
      show('Ticket created');
      navigate(`${ROUTES.TICKETS}/${ticket.id}`);
    },
  });

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <Link to={ROUTES.TICKETS} className="text-sm text-indigo-600 hover:underline">
        ← Tickets
      </Link>
      <Card>
        <CardHeader>
          <CardTitle>Raise ticket</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Input label="Title" value={title} onChange={(e) => setTitle(e.target.value)} required />
          <Select
            label="Project"
            value={projectId}
            onChange={(e) => setProjectId(e.target.value)}
            options={(projects ?? []).map((p) => ({ value: p.id, label: p.name }))}
          />
          <Select
            label="Priority"
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
            options={[
              { value: 'low', label: 'Low' },
              { value: 'medium', label: 'Medium' },
              { value: 'high', label: 'High' },
              { value: 'critical', label: 'Critical' },
            ]}
          />
          <Button onClick={() => mutation.mutate()} disabled={!title || !projectId} loading={mutation.isPending}>
            Submit ticket
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
