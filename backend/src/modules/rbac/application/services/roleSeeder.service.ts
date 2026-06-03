import { roleRepository } from '@modules/rbac/infrastructure/repositories/role.repository';
import { permissionService } from './permission.service';
import { SYSTEM_ROLE_DEFINITIONS } from '@modules/rbac/domain/roleDefinitions';
import { UserRole } from '@shared/constants/enums';
import { IRole } from '@modules/rbac/infrastructure/models/role.model';
import { logger } from '@infrastructure/logger/winston.logger';

export class RoleSeederService {
  async seedOrganizationRoles(organizationId: string): Promise<IRole[]> {
    await permissionService.seedCatalog();

    const existing = await roleRepository.findAllByOrganization(organizationId);
    if (existing.length >= SYSTEM_ROLE_DEFINITIONS.length) {
      return existing;
    }

    const created: IRole[] = [];

    for (const definition of SYSTEM_ROLE_DEFINITIONS) {
      const found = await roleRepository.findByOrgAndSlug(organizationId, definition.slug);
      if (found) {
        created.push(found);
        continue;
      }

      const role = await roleRepository.create({
        organizationId: organizationId as unknown as IRole['organizationId'],
        name: definition.name,
        slug: definition.slug,
        description: definition.description,
        permissions: definition.permissions,
        isSystem: true,
      });

      created.push(role);
      logger.debug('System role created', { organizationId, slug: definition.slug });
    }

    return created;
  }

  async getAdminRole(organizationId: string): Promise<IRole> {
    let role = await roleRepository.findByOrgAndSlug(organizationId, UserRole.ADMIN);

    if (!role) {
      await this.seedOrganizationRoles(organizationId);
      role = await roleRepository.findByOrgAndSlug(organizationId, UserRole.ADMIN);
    }

    if (!role) {
      throw new Error(`Admin role not found for organization ${organizationId}`);
    }

    return role;
  }
}

export const roleSeederService = new RoleSeederService();
