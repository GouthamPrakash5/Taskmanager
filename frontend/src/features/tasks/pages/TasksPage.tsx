import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@/app/store/authStore';
import { tasksApi } from '@/features/tasks/api/tasksApi';
import { ROUTES } from '@/shared/constants/routes';
import { Button } from '@/shared/components/ui/Button';

export function TasksPage() {
  const hasReadAll = useAuthStore((s) => s.hasPermission('tasks:read:all'));
  const canCreate = useAuthStore((s) => s.hasPermission('tasks:create'));

  const { data, isLoading } = useQuery({
    queryKey: ['tasks', hasReadAll ? 'all' : 'my'],
    queryFn: () => tasksApi.list(hasReadAll),
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Tasks</h2>
        {canCreate && (
          <Link to={ROUTES.TASKS_NEW}>
            <Button size="sm">New task</Button>
          </Link>
        )}
      </div>
      {isLoading ? (
        <p className="text-slate-500">Loading…</p>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-slate-50 text-slate-600">
              <tr>
                <th className="px-4 py-3">ID</th>
                <th className="px-4 py-3">Title</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Priority</th>
              </tr>
            </thead>
            <tbody>
              {(data ?? []).map((t) => (
                <tr key={t.id} className="border-b last:border-0">
                  <td className="px-4 py-3 font-mono text-xs">{t.taskId}</td>
                  <td className="px-4 py-3">
                    <Link to={`${ROUTES.TASKS}/${t.id}`} className="text-indigo-600 hover:underline">
                      {t.title}
                    </Link>
                  </td>
                  <td className="px-4 py-3 capitalize">{t.status.replace('_', ' ')}</td>
                  <td className="px-4 py-3 capitalize">{t.priority}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
