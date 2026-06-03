import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '@/app/store/authStore';
import { ROUTES } from '@/shared/constants/routes';
import { connectSocket } from '@/shared/lib/socketClient';
import { useEffect } from 'react';

export function ProtectedRoute() {
  const accessToken = useAuthStore((s) => s.accessToken);

  useEffect(() => {
    if (accessToken) connectSocket();
  }, [accessToken]);

  if (!accessToken) {
    return <Navigate to={ROUTES.LOGIN} replace />;
  }

  return <Outlet />;
}
