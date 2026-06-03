import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { usersApi } from '@/features/users/api/usersApi';
import { ROUTES } from '@/shared/constants/routes';
import { useAuthStore } from '@/app/store/authStore';
import { Button } from '@/shared/components/ui/Button';
import { Input } from '@/shared/components/ui/Input';

export function UsersPage() {
  const canCreate = useAuthStore((s) => s.hasPermission('users:create'));
  const [search, setSearch] = useState('');

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['users', search],
    queryFn: () => usersApi.list(search ? { search } : undefined),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-2xl font-bold">Users</h2>
        {canCreate && (
          <Link to={`${ROUTES.USERS}/new`}>
            <Button>Create user</Button>
          </Link>
        )}
      </div>

      <div className="max-w-md">
        <Input
          label="Search"
          placeholder="Name or email…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && refetch()}
        />
      </div>

      {isLoading ? (
        <p className="text-slate-500">Loading…</p>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-slate-50 text-slate-600">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {(data ?? []).length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                    No users found.{' '}
                    {canCreate && (
                      <Link to={`${ROUTES.USERS}/new`} className="font-medium text-indigo-600 hover:underline">
                        Create the first user
                      </Link>
                    )}
                  </td>
                </tr>
              ) : (
                (data ?? []).map((u) => (
                  <tr key={u.id} className="border-b last:border-0 hover:bg-slate-50/50">
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {u.firstName} {u.lastName}
                    </td>
                    <td className="px-4 py-3">{u.email}</td>
                    <td className="px-4 py-3 capitalize">{u.roleSlug.replace(/_/g, ' ')}</td>
                    <td className="px-4 py-3">
                      <span
                        className={
                          u.isActive
                            ? 'inline-flex rounded-full bg-green-50 px-2 py-0.5 text-xs font-medium text-green-700'
                            : 'inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600'
                        }
                      >
                        {u.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        to={`${ROUTES.USERS}/${u.id}`}
                        className="text-sm font-medium text-indigo-600 hover:underline"
                      >
                        View
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
