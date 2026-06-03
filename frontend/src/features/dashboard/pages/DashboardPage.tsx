import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@/app/store/authStore';
import { analyticsApi, type AdminDashboard, type DashboardKpis } from '@/features/dashboard/api/analyticsApi';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/Card';

function KpiCard({ label, value }: { label: string; value: string | number }) {
  return (
    <Card>
      <CardContent className="pt-6">
        <p className="text-sm text-slate-500">{label}</p>
        <p className="mt-1 text-3xl font-bold text-slate-900">{value}</p>
      </CardContent>
    </Card>
  );
}

export function DashboardPage() {
  const roleSlug = useAuthStore((s) => s.user?.roleSlug);
  const hasPermission = useAuthStore((s) => s.hasPermission);

  const endpoint =
    roleSlug === 'hr' && hasPermission('analytics:hr')
      ? 'hr'
      : roleSlug === 'client' && hasPermission('analytics:client')
        ? 'client'
        : roleSlug === 'team_lead' && hasPermission('analytics:team_lead')
          ? 'teamLead'
          : hasPermission('analytics:admin')
            ? 'admin'
            : hasPermission('analytics:member')
              ? 'member'
              : null;

  const { data, isLoading, error } = useQuery({
    queryKey: ['dashboard', endpoint],
    queryFn: async (): Promise<AdminDashboard | { kpis: DashboardKpis }> => {
      if (endpoint === 'admin') return analyticsApi.admin();
      if (endpoint === 'hr') return analyticsApi.hr();
      if (endpoint === 'client') return analyticsApi.client();
      if (endpoint === 'teamLead') return analyticsApi.teamLead();
      if (endpoint === 'member') return analyticsApi.member();
      return { kpis: {} };
    },
    enabled: !!endpoint,
  });

  if (!endpoint) {
    return (
      <div>
        <h2 className="text-2xl font-bold">Welcome</h2>
        <p className="mt-2 text-slate-600">Use the sidebar to navigate your workspace.</p>
      </div>
    );
  }

  if (isLoading) return <p className="text-slate-500">Loading dashboard…</p>;
  if (error) return <p className="text-red-600">Failed to load dashboard</p>;

  const kpis = (data?.kpis ?? {}) as DashboardKpis;
  const charts = 'charts' in (data ?? {}) ? (data as AdminDashboard).charts : undefined;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Dashboard</h2>
        <p className="text-slate-500">Overview for your role</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.totalUsers != null && <KpiCard label="Users" value={kpis.totalUsers} />}
        {kpis.activeProjects != null && <KpiCard label="Active projects" value={kpis.activeProjects} />}
        {kpis.openTasks != null && <KpiCard label="Open tasks" value={kpis.openTasks} />}
        {kpis.openTickets != null && <KpiCard label="Open tickets" value={kpis.openTickets} />}
        {kpis.attendanceRate != null && <KpiCard label="Attendance %" value={`${kpis.attendanceRate}%`} />}
        {kpis.pendingLeaves != null && <KpiCard label="Pending leaves" value={kpis.pendingLeaves} />}
        {kpis.myOpenTasks != null && <KpiCard label="My open tasks" value={kpis.myOpenTasks} />}
        {kpis.myOpenTickets != null && <KpiCard label="My tickets" value={kpis.myOpenTickets} />}
        {kpis.myProjects != null && <KpiCard label="My projects" value={kpis.myProjects} />}
      </div>

      {charts && (
        <Card>
          <CardHeader>
            <CardTitle>Insights</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-6 md:grid-cols-3">
              <div>
                <p className="mb-2 text-sm font-medium">Projects by status</p>
                <ul className="space-y-1 text-sm text-slate-600">
                  {charts.projectStatus?.map((p: { status: string; count: number }) => (
                    <li key={p.status}>
                      {p.status}: {p.count}
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="mb-2 text-sm font-medium">Tasks by status</p>
                <ul className="space-y-1 text-sm text-slate-600">
                  {charts.taskByStatus?.map((t: { status: string; count: number }) => (
                    <li key={t.status}>
                      {t.status}: {t.count}
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="mb-2 text-sm font-medium">Tickets by priority</p>
                <ul className="space-y-1 text-sm text-slate-600">
                  {charts.ticketByPriority?.map((t: { priority: string; count: number }) => (
                    <li key={t.priority}>
                      {t.priority}: {t.count}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
