import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { authApi } from '@/features/auth/api/authApi';
import { useAuthStore } from '@/app/store/authStore';
import { connectSocket } from '@/shared/lib/socketClient';
import { ROUTES } from '@/shared/constants/routes';
import { Button } from '@/shared/components/ui/Button';
import { Input } from '@/shared/components/ui/Input';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/Card';
import { ApiError } from '@/shared/lib/apiClient';

export function RegisterPage() {
  const navigate = useNavigate();
  const setAuth = useAuthStore((s) => s.setAuth);
  const [form, setForm] = useState({
    organizationName: '',
    firstName: '',
    lastName: '',
    email: '',
    password: '',
  });
  const [error, setError] = useState('');

  const mutation = useMutation({
    mutationFn: authApi.register,
    onSuccess: (data) => {
      setAuth({
        accessToken: data.accessToken,
        user: data.user,
        organization: data.organization,
      });
      connectSocket();
      navigate(ROUTES.DASHBOARD);
    },
    onError: (err) => {
      if (err instanceof ApiError) {
        if (err.status === 429) {
          setError('Too many attempts. Wait a few minutes and try again, or restart the API server.');
          return;
        }
        const fieldMsgs = err.errors?.map((e) => (e.field ? `${e.field}: ${e.message}` : e.message));
        setError(fieldMsgs?.length ? fieldMsgs.join(' · ') : err.message);
        return;
      }
      setError('Registration failed');
    },
  });

  const update = (field: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-50 to-indigo-50 p-4">
      <Card className="w-full max-w-lg">
        <CardHeader>
          <CardTitle>Create organization</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setError('');
              mutation.mutate(form);
            }}
            className="grid gap-4 sm:grid-cols-2"
          >
            <div className="sm:col-span-2">
              <Input label="Organization name" value={form.organizationName} onChange={update('organizationName')} required />
            </div>
            <Input label="First name" value={form.firstName} onChange={update('firstName')} required />
            <Input label="Last name" value={form.lastName} onChange={update('lastName')} required />
            <div className="sm:col-span-2">
              <Input label="Email" type="email" value={form.email} onChange={update('email')} required />
            </div>
            <div className="sm:col-span-2">
              <Input label="Password" type="password" value={form.password} onChange={update('password')} required />
              <p className="mt-1 text-xs text-slate-500">
                At least 8 characters with uppercase, lowercase, a number, and a special character (e.g.{' '}
                <span className="font-mono">SecurePass1!</span>).
              </p>
            </div>
            {error && (
              <p className="text-sm text-red-600 sm:col-span-2">{error}</p>
            )}
            <div className="sm:col-span-2">
              <Button type="submit" className="w-full" loading={mutation.isPending}>
                Register
              </Button>
            </div>
          </form>
          <p className="mt-4 text-center text-sm text-slate-600">
            Already have an account?{' '}
            <Link to={ROUTES.LOGIN} className="font-medium text-indigo-600 hover:underline">
              Sign in
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
