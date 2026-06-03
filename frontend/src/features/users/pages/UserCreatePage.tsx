import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { usersApi } from '@/features/users/api/usersApi';
import { ROUTES } from '@/shared/constants/routes';
import { Button } from '@/shared/components/ui/Button';
import { Input } from '@/shared/components/ui/Input';
import { Select } from '@/shared/components/ui/Select';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/Card';
import { ApiError } from '@/shared/lib/apiClient';

const PASSWORD_HINT = 'At least 8 characters with uppercase, lowercase, a number, and a special character.';

export function UserCreatePage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    email: '',
    firstName: '',
    lastName: '',
    roleId: '',
    phone: '',
    password: '',
    sendWelcomeEmail: true,
  });
  const [error, setError] = useState('');
  const [tempPassword, setTempPassword] = useState<string | null>(null);

  const { data: roles, isLoading: rolesLoading } = useQuery({
    queryKey: ['roles'],
    queryFn: usersApi.listRoles,
  });

  const mutation = useMutation({
    mutationFn: () =>
      usersApi.create({
        email: form.email.trim(),
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        roleId: form.roleId,
        phone: form.phone.trim() || undefined,
        password: form.password.trim() || undefined,
        sendWelcomeEmail: form.sendWelcomeEmail,
      }),
    onSuccess: (data) => {
      if (data.temporaryPassword) {
        setTempPassword(data.temporaryPassword);
        return;
      }
      navigate(`${ROUTES.USERS}/${data.user.id}`);
    },
    onError: (err) => {
      if (err instanceof ApiError) {
        const fieldMsgs = err.errors?.map((e) => (e.field ? `${e.field}: ${e.message}` : e.message));
        setError(fieldMsgs?.length ? fieldMsgs.join(' · ') : err.message);
        return;
      }
      setError('Failed to create user');
    },
  });

  const update = (field: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const value = e.target.type === 'checkbox' ? (e.target as HTMLInputElement).checked : e.target.value;
    setForm((f) => ({ ...f, [field]: value }));
  };

  const roleOptions =
    roles?.map((r) => ({
      value: r.id,
      label: `${r.name} (${r.slug.replace(/_/g, ' ')})`,
    })) ?? [];

  if (tempPassword) {
    return (
      <div className="mx-auto max-w-lg space-y-4">
        <h2 className="text-2xl font-bold">User created</h2>
        <Card>
          <CardContent className="space-y-4 pt-6">
            <p className="text-sm text-slate-600">
              Share this temporary password with the user. They should change it after first login.
            </p>
            <p className="rounded-lg bg-slate-100 px-4 py-3 font-mono text-sm">{tempPassword}</p>
            <div className="flex gap-3">
              <Button onClick={() => navigate(ROUTES.USERS)}>Back to users</Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Create user</h2>
        <Link to={ROUTES.USERS} className="text-sm font-medium text-indigo-600 hover:underline">
          Back to users
        </Link>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>New team member</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setError('');
              if (!form.roleId) {
                setError('Please select a role');
                return;
              }
              mutation.mutate();
            }}
            className="grid gap-4 sm:grid-cols-2"
          >
            <div className="sm:col-span-2">
              <Input label="Email" type="email" value={form.email} onChange={update('email')} required />
            </div>
            <Input label="First name" value={form.firstName} onChange={update('firstName')} required />
            <Input label="Last name" value={form.lastName} onChange={update('lastName')} required />
            <div className="sm:col-span-2">
              {rolesLoading ? (
                <p className="text-sm text-slate-500">Loading roles…</p>
              ) : (
                <Select
                  label="Role"
                  value={form.roleId}
                  onChange={update('roleId')}
                  options={roleOptions}
                  placeholder="Select role"
                  required
                />
              )}
            </div>
            <Input label="Phone (optional)" value={form.phone} onChange={update('phone')} />
            <div className="sm:col-span-2">
              <Input
                label="Password (optional)"
                type="password"
                value={form.password}
                onChange={update('password')}
              />
              <p className="mt-1 text-xs text-slate-500">
                Leave blank to auto-generate a temporary password. {PASSWORD_HINT}
              </p>
            </div>
            <div className="flex items-center gap-2 sm:col-span-2">
              <input
                id="sendWelcomeEmail"
                type="checkbox"
                checked={form.sendWelcomeEmail}
                onChange={update('sendWelcomeEmail')}
                className="h-4 w-4 rounded border-slate-300"
              />
              <label htmlFor="sendWelcomeEmail" className="text-sm text-slate-700">
                Send welcome email when email is configured
              </label>
            </div>
            {error && <p className="text-sm text-red-600 sm:col-span-2">{error}</p>}
            <div className="flex gap-3 sm:col-span-2">
              <Button type="submit" loading={mutation.isPending} disabled={rolesLoading}>
                Create user
              </Button>
              <Button type="button" variant="secondary" onClick={() => navigate(ROUTES.USERS)}>
                Cancel
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
