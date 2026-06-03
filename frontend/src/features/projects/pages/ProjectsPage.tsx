import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ROUTES } from '@/shared/constants/routes';
import { projectsApi } from '@/features/projects/api/projectsApi';
import { useAuthStore } from '@/app/store/authStore';
import { Button } from '@/shared/components/ui/Button';
import { Input } from '@/shared/components/ui/Input';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/Card';

export function ProjectsPage() {
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const canCreate = useAuthStore((s) => s.hasPermission('projects:create'));
  const [name, setName] = useState('');

  const { data: projects, isLoading } = useQuery({
    queryKey: ['projects'],
    queryFn: projectsApi.list,
  });

  const createMutation = useMutation({
    mutationFn: () => projectsApi.create({ name, teamLeadId: user!.id }),
    onSuccess: () => {
      setName('');
      queryClient.invalidateQueries({ queryKey: ['projects'] });
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Projects</h2>
      </div>

      {canCreate && (
        <Card>
          <CardHeader>
            <CardTitle>New project</CardTitle>
          </CardHeader>
          <CardContent className="flex gap-3">
            <Input
              placeholder="Project name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="max-w-md"
            />
            <Button onClick={() => createMutation.mutate()} disabled={!name.trim()} loading={createMutation.isPending}>
              Create
            </Button>
          </CardContent>
        </Card>
      )}

      {isLoading ? (
        <p className="text-slate-500">Loading…</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {(projects ?? []).map((p) => (
            <Card key={p.id}>
              <CardContent className="pt-6">
                <Link to={`${ROUTES.PROJECTS}/${p.id}`} className="font-semibold text-slate-900 hover:text-indigo-600">
                  {p.name}
                </Link>
                <p className="mt-1 text-sm capitalize text-slate-500">{p.status}</p>
                {p.description && <p className="mt-2 text-sm text-slate-600 line-clamp-2">{p.description}</p>}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
