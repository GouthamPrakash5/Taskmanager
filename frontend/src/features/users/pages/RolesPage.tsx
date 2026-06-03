import { useQuery } from '@tanstack/react-query';
import { usersApi } from '@/features/users/api/usersApi';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/Card';

export function RolesPage() {
  const { data: roles, isLoading } = useQuery({
    queryKey: ['roles'],
    queryFn: usersApi.listRoles,
  });

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Roles & permissions</h2>
      <p className="text-sm text-slate-600">
        System roles are predefined. Custom role creation is available via the API for administrators.
      </p>

      {isLoading ? (
        <p className="text-slate-500">Loading roles…</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {(roles ?? []).map((role) => (
            <Card key={role.id}>
              <CardHeader>
                <CardTitle className="text-base">{role.name}</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-slate-600">
                <p>
                  <span className="font-medium text-slate-800">Slug:</span> {role.slug}
                </p>
                <p className="mt-1">
                  <span className="font-medium text-slate-800">Type:</span>{' '}
                  {role.isSystem ? 'System role' : 'Custom role'}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
