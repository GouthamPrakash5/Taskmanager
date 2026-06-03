import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { projectsApi } from '@/features/projects/api/projectsApi';
import { ROUTES } from '@/shared/constants/routes';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/Card';

export function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();

  const { data: dashboard, isLoading } = useQuery({
    queryKey: ['project-dashboard', id],
    queryFn: () => projectsApi.dashboard(id!),
    enabled: !!id,
  });

  const { data: backlog } = useQuery({
    queryKey: ['project-backlog', id],
    queryFn: () => projectsApi.backlog(id!),
    enabled: !!id,
  });

  const { data: members } = useQuery({
    queryKey: ['project-members', id],
    queryFn: () => projectsApi.members(id!),
    enabled: !!id,
  });

  if (isLoading || !dashboard) {
    return <p className="text-slate-500">Loading project…</p>;
  }

  const { project, metrics } = dashboard;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link to={ROUTES.PROJECTS} className="text-sm text-indigo-600 hover:underline">
          ← Projects
        </Link>
        <h2 className="text-2xl font-bold">{project.name}</h2>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-sm capitalize text-slate-600">{project.status}</span>
      </div>

      {project.description && <p className="text-slate-600">{project.description}</p>}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-slate-500">Tasks</p>
            <p className="text-2xl font-bold">{metrics.totalTasks}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-slate-500">Completed</p>
            <p className="text-2xl font-bold">{metrics.completedTasks}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-slate-500">Open tickets</p>
            <p className="text-2xl font-bold">{metrics.openTickets}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-slate-500">Progress</p>
            <p className="text-2xl font-bold">{metrics.progress}%</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Backlog</CardTitle>
          </CardHeader>
          <CardContent>
            {(backlog ?? []).length === 0 ? (
              <p className="text-sm text-slate-500">No backlog tasks</p>
            ) : (
              <ul className="space-y-2">
                {(backlog ?? []).map((t) => (
                  <li key={t.id} className="flex items-center justify-between text-sm">
                    <Link to={`${ROUTES.TASKS}/${t.id}`} className="font-medium text-indigo-600 hover:underline">
                      {t.taskId} — {t.title}
                    </Link>
                    <span className="capitalize text-slate-500">{t.status.replace('_', ' ')}</span>
                  </li>
                ))}
              </ul>
            )}
            <Link
              to={`${ROUTES.TASKS}/new?projectId=${id}`}
              className="mt-4 inline-block rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Add task
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Members</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm">
              {(members ?? []).map((m) => (
                <li key={m.id} className="flex justify-between">
                  <span>
                    {m.user ? `${m.user.firstName} ${m.user.lastName}` : m.userId}
                    <span className="ml-2 text-slate-500">{m.user?.email}</span>
                  </span>
                  <span className="capitalize text-slate-500">{m.role}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
