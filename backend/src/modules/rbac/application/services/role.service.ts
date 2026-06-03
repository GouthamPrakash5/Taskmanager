import { roleRepository } from '@modules/rbac/infrastructure/repositories/role.repository';
import { permissionCacheService } from './permissionCache.service';
import { accessControlService } from './accessControl.service';
import { auditService } from '@modules/audit/application/services/audit.service';
import { AuthenticatedUser } from '@shared/types/common.types';
import { ConflictError, NotFoundError, ValidationError, AuthorizationError } from '@shared/errors/AppError';
import { AuditAction, UserRole } from '@shared/constants/enums';
import { buildPaginationMeta } from '@shared/utils/pagination';
import { generateSlug } from '@shared/utils/slugify';
import { IRole } from '@modules/rbac/infrastructure/models/role.model';
import { ALL_PERMISSIONS } from '@shared/constants/permissions';

export interface CreateRoleInput {
  name: string;
  slug?: string;
  description?: string;
  permissions: string[];
}

export interface UpdateRoleInput {
  name?: string;
  description?: string;
  permissions?: string[];
}

export class RoleService {
  private formatRole(role: IRole) {
    return {
      id: role._id.toString(),
      organizationId: role.organizationId?.toString() ?? null,
      name: role.name,
      slug: role.slug,
      description: role.description,
      permissions: role.permissions,
      permissionCount: role.permissions.length,
      isSystem: role.isSystem,
      createdAt: role.createdAt,
      updatedAt: role.updatedAt,
    };
  }

  async list(organizationId: string, page: number, limit: number, search?: string) {
    const { roles, total } = await roleRepository.findByOrganization({
      organizationId,
      page,
      limit,
      search,
    });

    return {
      roles: roles.map((r) => this.formatRole(r)),
      meta: buildPaginationMeta(total, page, limit),
    };
  }

  async getById(id: string, organizationId: string) {
    const role = await roleRepository.findById(id, organizationId);
    if (!role) {
      throw new NotFoundError('Role');
    }
    return this.formatRole(role);
  }

  async create(organizationId: string, input: CreateRoleInput, actor: AuthenticatedUser) {
    const slug = input.slug ?? generateSlug(input.name);

    const existing = await roleRepository.findByOrgAndSlug(organizationId, slug);
    if (existing) {
      throw new ConflictError(`Role with slug "${slug}" already exists`);
    }

    const { valid, invalid } = accessControlService.validatePermissionSlugs(input.permissions);
    if (invalid.length > 0) {
      throw new ValidationError('Invalid permission slugs', [
        { field: 'permissions', message: `Unknown permissions: ${invalid.join(', ')}` },
      ]);
    }

    const role = await roleRepository.create({
      organizationId: organizationId as unknown as IRole['organizationId'],
      name: input.name,
      slug,
      description: input.description ?? '',
      permissions: valid,
      isSystem: false,
    });

    await auditService.log({
      organizationId,
      actorId: actor.id,
      actorEmail: actor.email,
      action: AuditAction.CREATE,
      resource: 'roles',
      resourceId: role._id.toString(),
      changes: { before: null, after: { name: role.name, slug: role.slug, permissions: valid } },
    });

    return this.formatRole(role);
  }

  async update(id: string, organizationId: string, input: UpdateRoleInput, actor: AuthenticatedUser) {
    const role = await roleRepository.findById(id, organizationId);
    if (!role) {
      throw new NotFoundError('Role');
    }

    if (role.slug === UserRole.ADMIN && input.permissions) {
      const hasAll = ALL_PERMISSIONS.every((p) => input.permissions!.includes(p));
      if (!hasAll) {
        throw new AuthorizationError('Administrator role must retain all permissions');
      }
    }

    if (role.isSystem && role.slug !== UserRole.ADMIN) {
      if (input.name && input.name !== role.name) {
        throw new AuthorizationError('System role name cannot be changed');
      }
    }

    const updateData: UpdateRoleInput & { permissions?: string[] } = {};

    if (input.name) updateData.name = input.name;
    if (input.description !== undefined) updateData.description = input.description;

    if (input.permissions) {
      const { valid, invalid } = accessControlService.validatePermissionSlugs(input.permissions);
      if (invalid.length > 0) {
        throw new ValidationError('Invalid permission slugs', [
          { field: 'permissions', message: `Unknown permissions: ${invalid.join(', ')}` },
        ]);
      }
      updateData.permissions = valid;
    }

    const updated = await roleRepository.updateById(id, organizationId, updateData);
    if (!updated) {
      throw new NotFoundError('Role');
    }

    await permissionCacheService.invalidateOrganization(organizationId);

    await auditService.log({
      organizationId,
      actorId: actor.id,
      actorEmail: actor.email,
      action: AuditAction.UPDATE,
      resource: 'roles',
      resourceId: id,
      changes: {
        before: { permissions: role.permissions, name: role.name },
        after: { permissions: updated.permissions, name: updated.name },
      },
    });

    return this.formatRole(updated);
  }

  async delete(id: string, organizationId: string, actor: AuthenticatedUser) {
    const role = await roleRepository.findById(id, organizationId);
    if (!role) {
      throw new NotFoundError('Role');
    }

    if (role.isSystem) {
      throw new AuthorizationError('System roles cannot be deleted');
    }

    const userCount = await roleRepository.countUsersWithRole(id);
    if (userCount > 0) {
      throw new ConflictError(`Cannot delete role assigned to ${userCount} active user(s)`);
    }

    await roleRepository.deleteById(id, organizationId);

    await permissionCacheService.invalidateOrganization(organizationId);

    await auditService.log({
      organizationId,
      actorId: actor.id,
      actorEmail: actor.email,
      action: AuditAction.DELETE,
      resource: 'roles',
      resourceId: id,
      changes: { before: { name: role.name, slug: role.slug }, after: null },
    });
  }

  async getUserPermissions(userId: string, organizationId: string, roleId: string): Promise<string[]> {
    const cached = await permissionCacheService.get(organizationId, userId);
    if (cached) {
      return cached;
    }

    const role = await roleRepository.findById(roleId, organizationId);
    const permissions = role?.permissions ?? [];

    await permissionCacheService.set(organizationId, userId, permissions);
    return permissions;
  }

  async invalidateUserPermissions(organizationId: string, userId: string): Promise<void> {
    await permissionCacheService.invalidateUser(organizationId, userId);
  }
}

export const roleService = new RoleService();
