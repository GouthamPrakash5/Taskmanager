import { accessControlService } from '../../src/modules/rbac/application/services/accessControl.service';
import { AuthenticatedUser } from '../../src/shared/types/common.types';
import { Permissions } from '../../src/shared/constants/permissions';
import { UserRole } from '../../src/shared/constants/enums';
import { SYSTEM_ROLE_DEFINITIONS } from '../../src/modules/rbac/domain/roleDefinitions';

describe('AccessControlService', () => {
  const adminUser: AuthenticatedUser = {
    id: 'admin-id',
    email: 'admin@test.com',
    organizationId: 'org-id',
    roleSlug: UserRole.ADMIN,
    permissions: [Permissions.USERS_READ],
    firstName: 'Admin',
    lastName: 'User',
  };

  const memberUser: AuthenticatedUser = {
    id: 'member-id',
    email: 'member@test.com',
    organizationId: 'org-id',
    roleSlug: UserRole.TEAM_MEMBER,
    permissions: [Permissions.TASKS_UPDATE_ASSIGNED, Permissions.TICKETS_READ_OWN],
    firstName: 'Member',
    lastName: 'User',
  };

  it('should grant all permissions to admin', () => {
    expect(accessControlService.hasPermission(adminUser, Permissions.AUDIT_READ)).toBe(true);
    expect(accessControlService.isAdmin(adminUser)).toBe(true);
  });

  it('should check member permissions correctly', () => {
    expect(accessControlService.hasPermission(memberUser, Permissions.TASKS_UPDATE_ASSIGNED)).toBe(true);
    expect(accessControlService.hasPermission(memberUser, Permissions.USERS_CREATE)).toBe(false);
  });

  it('should validate permission slugs', () => {
    const result = accessControlService.validatePermissionSlugs([
      Permissions.USERS_READ,
      'invalid:permission',
    ]);
    expect(result.valid).toEqual([Permissions.USERS_READ]);
    expect(result.invalid).toEqual(['invalid:permission']);
  });

  it('should enforce scoped ticket read own', () => {
    expect(
      accessControlService.canAccessWithScope(memberUser, Permissions.TICKETS_READ_OWN, {
        reporterId: 'member-id',
      }),
    ).toBe(true);

    expect(
      accessControlService.canAccessWithScope(memberUser, Permissions.TICKETS_READ_OWN, {
        reporterId: 'other-id',
      }),
    ).toBe(false);
  });

  it('should enforce scoped task update assigned', () => {
    expect(
      accessControlService.canAccessWithScope(memberUser, Permissions.TASKS_UPDATE_ASSIGNED, {
        assigneeId: 'member-id',
      }),
    ).toBe(true);

    expect(
      accessControlService.canAccessWithScope(memberUser, Permissions.TASKS_UPDATE_ASSIGNED, {
        assigneeId: 'other-id',
        teamLeadId: 'other-lead',
      }),
    ).toBe(false);
  });
});

describe('System Role Definitions', () => {
  it('should define all 8 system roles', () => {
    expect(SYSTEM_ROLE_DEFINITIONS).toHaveLength(8);
  });

  it('should give admin all permissions', () => {
    const admin = SYSTEM_ROLE_DEFINITIONS.find((r) => r.slug === UserRole.ADMIN)!;
    expect(admin.permissions.length).toBeGreaterThan(50);
  });

  it('should give client limited permissions', () => {
    const client = SYSTEM_ROLE_DEFINITIONS.find((r) => r.slug === UserRole.CLIENT)!;
    expect(client.permissions).toContain(Permissions.TICKETS_READ_OWN);
    expect(client.permissions).not.toContain(Permissions.USERS_CREATE);
  });
});
