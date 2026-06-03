import { AuthenticatedUser } from '@shared/types/common.types';
import { Permission, ALL_PERMISSIONS } from '@shared/constants/permissions';
import { UserRole } from '@shared/constants/enums';

export interface AccessContext {
  resourceOwnerId?: string;
  assigneeId?: string;
  reporterId?: string;
  teamLeadId?: string;
  clientId?: string;
  projectMemberIds?: string[];
  teamMemberIds?: string[];
  managerId?: string;
  teamId?: string;
}

export class AccessControlService {
  hasPermission(user: AuthenticatedUser | undefined, permission: Permission | string): boolean {
    if (!user) return false;
    if (user.roleSlug === UserRole.ADMIN) return true;
    return user.permissions.includes(permission);
  }

  hasAnyPermission(user: AuthenticatedUser | undefined, permissions: string[]): boolean {
    if (!user) return false;
    if (user.roleSlug === UserRole.ADMIN) return true;
    return permissions.some((p) => user.permissions.includes(p));
  }

  hasAllPermissions(user: AuthenticatedUser | undefined, permissions: string[]): boolean {
    if (!user) return false;
    if (user.roleSlug === UserRole.ADMIN) return true;
    return permissions.every((p) => user.permissions.includes(p));
  }

  isAdmin(user: AuthenticatedUser | undefined): boolean {
    return user?.roleSlug === UserRole.ADMIN;
  }

  canAccessWithScope(
    user: AuthenticatedUser,
    permission: Permission | string,
    context: AccessContext = {},
  ): boolean {
    if (this.isAdmin(user)) return true;
    if (!user.permissions.includes(permission)) return false;

    switch (permission) {
      case 'users:read':
        return this.canReadUsers(user, context);
      case 'users:update':
        return this.canUpdateUser(user, context);
      case 'projects:read:assigned':
      case 'projects:update':
      case 'projects:assign_members':
        return this.canAccessProject(user, context);
      case 'tasks:read:assigned':
        return this.canReadTask(user, context);
      case 'tasks:update:assigned':
        return this.canUpdateAssignedTask(user, context);
      case 'tickets:read:own':
        return context.reporterId === user.id;
      case 'tickets:close':
        return context.assigneeId === user.id || user.permissions.includes('tickets:update');
      case 'attendance:read:all':
        return this.canReadTeamAttendance(user, context);
      case 'leaves:approve':
        return this.canApproveLeave(user, context);
      case 'workflow:approve:client':
        return context.clientId === user.id;
      default:
        return true;
    }
  }

  private canReadUsers(user: AuthenticatedUser, context: AccessContext): boolean {
    if (user.permissions.includes('users:read') && !context.resourceOwnerId) return true;
    if (context.teamMemberIds?.includes(context.resourceOwnerId ?? '')) return true;
    if (context.managerId === user.id) return true;
    return context.resourceOwnerId === user.id;
  }

  private canUpdateUser(user: AuthenticatedUser, context: AccessContext): boolean {
    if (context.resourceOwnerId === user.id) {
      return user.permissions.includes('users:update:own');
    }
    return user.permissions.includes('users:update');
  }

  private canAccessProject(user: AuthenticatedUser, context: AccessContext): boolean {
    if (context.teamLeadId === user.id || context.clientId === user.id) return true;
    return context.projectMemberIds?.includes(user.id) ?? false;
  }

  private canReadTask(user: AuthenticatedUser, context: AccessContext): boolean {
    if (context.assigneeId === user.id || context.reporterId === user.id) return true;
    return this.canAccessProject(user, context);
  }

  private canUpdateAssignedTask(user: AuthenticatedUser, context: AccessContext): boolean {
    if (context.assigneeId === user.id) return true;
    return context.teamLeadId === user.id;
  }

  private canReadTeamAttendance(user: AuthenticatedUser, context: AccessContext): boolean {
    if (context.managerId === user.id) return true;
    if (context.teamId && context.teamId === user.id) return false;
    return context.teamMemberIds?.includes(context.resourceOwnerId ?? '') ?? false;
  }

  private canApproveLeave(user: AuthenticatedUser, context: AccessContext): boolean {
    if (user.permissions.includes('leaves:read:all')) return true;
    return context.managerId === user.id || context.teamMemberIds?.includes(context.resourceOwnerId ?? '') === true;
  }

  validatePermissionSlugs(slugs: string[]): { valid: string[]; invalid: string[] } {
    const validSet = new Set<string>(ALL_PERMISSIONS);
    const valid: string[] = [];
    const invalid: string[] = [];

    for (const slug of slugs) {
      if (validSet.has(slug)) {
        valid.push(slug);
      } else {
        invalid.push(slug);
      }
    }

    return { valid, invalid };
  }
}

export const accessControlService = new AccessControlService();

export function hasPermission(user: AuthenticatedUser | undefined, permission: string): boolean {
  return accessControlService.hasPermission(user, permission);
}
