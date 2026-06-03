import { LogOut } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/app/store/authStore';
import { authApi } from '@/features/auth/api/authApi';
import { disconnectSocket } from '@/shared/lib/socketClient';
import { ROUTES } from '@/shared/constants/routes';
import { Button } from '@/shared/components/ui/Button';

export function Header() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const clearAuth = useAuthStore((s) => s.clearAuth);

  const handleLogout = async () => {
    try {
      await authApi.logout();
    } finally {
      disconnectSocket();
      clearAuth();
      navigate(ROUTES.LOGIN);
    }
  };

  return (
    <header className="flex h-16 items-center justify-between border-b border-slate-200 bg-white px-6">
      <div />
      <div className="flex items-center gap-4">
        <div className="text-right">
          <p className="text-sm font-medium text-slate-900">{user?.fullName}</p>
          <p className="text-xs capitalize text-slate-500">{user?.roleSlug?.replace('_', ' ')}</p>
        </div>
        <Button variant="ghost" size="sm" onClick={handleLogout} aria-label="Logout">
          <LogOut className="h-4 w-4" />
        </Button>
      </div>
    </header>
  );
}
