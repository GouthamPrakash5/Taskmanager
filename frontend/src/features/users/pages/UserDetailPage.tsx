import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { usersApi } from '@/features/users/api/usersApi';
import { ROUTES } from '@/shared/constants/routes';
import { useAuthStore } from '@/app/store/authStore';
import { Button } from '@/shared/components/ui/Button';
import { Input } from '@/shared/components/ui/Input';
import { Select } from '@/shared/components/ui/Select';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/Card';
import { ApiError } from '@/shared/lib/apiClient';

export function UserDetailPage() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const canUpdate = useAuthStore((s) => s.hasPermission('users:update'));
  const canDisable = useAuthStore((s) => s.hasPermission('users:disable'));
  const canAssignRole = useAuthStore((s) => s.hasPermission('users:assign_role'));

  const { data: user, isLoading, error } = useQuery({
    queryKey: ['users', id],
    queryFn: () => usersApi.getById(id!),
    enabled: !!id,
  });

  const { data: roles } = useQuery({
    queryKey: ['roles'],
    queryFn: usersApi.listRoles,
    enabled: canAssignRole,
  });

  const [form, setForm] = useState<{ firstName: string; lastName: string; phone: string; roleId: string } | null>(
    null,
  );
  const [saveError, setSaveError] = useState('');

  useEffect(() => {
    if (user) {
      setForm({
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone ?? '',
        roleId: '',
      });
    }
  }, [user]);

  const updateMutation = useMutation({
    mutationFn: () =>
      usersApi.update(id!, {
        firstName: form!.firstName.trim(),
        lastName: form!.lastName.trim(),
        phone: form!.phone.trim() || null,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      setSaveError('');
    },
    onError: (err) => setSaveError(err instanceof ApiError ? err.message : 'Update failed'),
  });

  const roleMutation = useMutation({
    mutationFn: () => usersApi.assignRole(id!, form!.roleId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users', id] });
      setSaveError('');
    },
    onError: (err) => setSaveError(err instanceof ApiError ? err.message : 'Role update failed'),
  });

  const activeMutation = useMutation({
    mutationFn: (isActive: boolean) => usersApi.setActive(id!, isActive),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['users', id] }),
  });

  if (isLoading) return <p className="text-slate-500">Loading user…</p>;
  if (error || !user) {
    return (
      <div className="space-y-4">
        <p className="text-red-600">User not found</p>
        <Link to={ROUTES.USERS} className="text-indigo-600 hover:underline">
          Back to users
        </Link>
      </div>
    );
  }

  const roleOptions =
    roles?.map((r) => ({
      value: r.id,
      label: `${r.name} (${r.slug.replace(/_/g, ' ')})`,
    })) ?? [];

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold">
            {user.firstName} {user.lastName}
          </h2>
          <p className="text-sm text-slate-500">{user.email}</p>
        </div>
        <Link to={ROUTES.USERS} className="text-sm font-medium text-indigo-600 hover:underline">
          Back to users
        </Link>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Account</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <dl className="grid gap-2 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-slate-500">Role</dt>
              <dd className="font-medium capitalize">{user.roleSlug.replace(/_/g, ' ')}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Status</dt>
              <dd className="font-medium">{user.isActive ? 'Active' : 'Inactive'}</dd>
            </div>
          </dl>

          {canDisable && (
            <Button
              variant={user.isActive ? 'danger' : 'secondary'}
              size="sm"
              loading={activeMutation.isPending}
              onClick={() => activeMutation.mutate(!user.isActive)}
            >
              {user.isActive ? 'Deactivate user' : 'Reactivate user'}
            </Button>
          )}
        </CardContent>
      </Card>

      {(canUpdate || canAssignRole) && form && (
        <Card>
          <CardHeader>
            <CardTitle>Edit user</CardTitle>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setSaveError('');
                if (canUpdate) updateMutation.mutate();
                if (canAssignRole && form.roleId) roleMutation.mutate();
              }}
              className="grid gap-4 sm:grid-cols-2"
            >
              {canUpdate && (
                <>
                  <Input
                    label="First name"
                    value={form.firstName}
                    onChange={(e) => setForm((f) => f && { ...f, firstName: e.target.value })}
                  />
                  <Input
                    label="Last name"
                    value={form.lastName}
                    onChange={(e) => setForm((f) => f && { ...f, lastName: e.target.value })}
                  />
                  <div className="sm:col-span-2">
                    <Input
                      label="Phone"
                      value={form.phone}
                      onChange={(e) => setForm((f) => f && { ...f, phone: e.target.value })}
                    />
                  </div>
                </>
              )}
              {canAssignRole && (
                <div className="sm:col-span-2">
                  <Select
                    label="Change role"
                    value={form.roleId}
                    onChange={(e) => setForm((f) => f && { ...f, roleId: e.target.value })}
                    options={roleOptions}
                    placeholder={`Current: ${user.roleSlug}`}
                  />
                </div>
              )}
              {saveError && <p className="text-sm text-red-600 sm:col-span-2">{saveError}</p>}
              <div className="sm:col-span-2">
                <Button type="submit" loading={updateMutation.isPending || roleMutation.isPending}>
                  Save changes
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
