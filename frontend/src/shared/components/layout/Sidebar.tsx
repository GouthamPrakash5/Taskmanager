import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  FolderKanban,
  CheckSquare,
  Ticket,
  Users,
  Bell,
  MessageSquare,
  Briefcase,
  Shield,
} from 'lucide-react';
import { cn } from '@/shared/lib/utils';
import { ROUTES } from '@/shared/constants/routes';
import { useAuthStore } from '@/app/store/authStore';

const navItems: {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  permission?: string;
  permissions?: string[];
}[] = [
  { to: ROUTES.DASHBOARD, label: 'Dashboard', icon: LayoutDashboard },
  { to: ROUTES.PROJECTS, label: 'Projects', icon: FolderKanban, permission: 'projects:read:assigned' },
  { to: ROUTES.TASKS, label: 'Tasks', icon: CheckSquare, permission: 'tasks:read:assigned' },
  { to: ROUTES.TICKETS, label: 'Tickets', icon: Ticket, permissions: ['tickets:read:all', 'tickets:read:own', 'tickets:read:project'] },
  { to: ROUTES.HR, label: 'HR', icon: Briefcase, permission: 'attendance:read:own' },
  { to: ROUTES.USERS, label: 'Users', icon: Users, permissions: ['users:read', 'users:read:own'] },
  { to: ROUTES.ROLES, label: 'Roles', icon: Shield, permission: 'users:read' },
  { to: ROUTES.CHAT, label: 'Chat', icon: MessageSquare, permission: 'chat:direct' },
  { to: ROUTES.NOTIFICATIONS, label: 'Notifications', icon: Bell, permission: 'notifications:read' },
];

export function Sidebar() {
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const organization = useAuthStore((s) => s.organization);

  const visible = navItems.filter((item) => {
    if (item.permissions) {
      return item.permissions.some((p) => hasPermission(p));
    }
    return !item.permission || hasPermission(item.permission);
  });

  return (
    <aside className="flex w-64 flex-col border-r border-slate-200 bg-white">
      <div className="border-b border-slate-100 px-6 py-5">
        <p className="text-xs font-medium uppercase tracking-wide text-indigo-600">Workforce</p>
        <h1 className="truncate text-lg font-bold text-slate-900">{organization?.name ?? 'Platform'}</h1>
      </div>
      <nav className="flex-1 space-y-1 p-4">
        {visible.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-50',
              )
            }
          >
            <Icon className="h-4 w-4 shrink-0" />
            {label}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
