import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { authApi } from '@/features/auth/api/authApi';
import { ROUTES } from '@/shared/constants/routes';
import { Button } from '@/shared/components/ui/Button';
import { Input } from '@/shared/components/ui/Input';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/Card';
import { ApiError } from '@/shared/lib/apiClient';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  const mutation = useMutation({
    mutationFn: authApi.forgotPassword,
    onSuccess: () => setSent(true),
    onError: (err) => {
      setError(err instanceof ApiError ? err.message : 'Request failed');
    },
  });

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-50 to-indigo-50 p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Forgot password</CardTitle>
          <p className="text-sm text-slate-500">We will email you a reset link if the account exists.</p>
        </CardHeader>
        <CardContent>
          {sent ? (
            <p className="text-sm text-slate-700">If an account exists for that email, a reset link has been sent.</p>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setError('');
                mutation.mutate({ email });
              }}
              className="space-y-4"
            >
              <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
              {error && <p className="text-sm text-red-600">{error}</p>}
              <Button type="submit" className="w-full" loading={mutation.isPending}>
                Send reset link
              </Button>
            </form>
          )}
          <p className="mt-4 text-center text-sm text-slate-600">
            <Link to={ROUTES.LOGIN} className="font-medium text-indigo-600 hover:underline">
              Back to sign in
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
