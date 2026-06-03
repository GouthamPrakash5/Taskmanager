import { permissionRepository } from '@modules/rbac/infrastructure/repositories/permission.repository';
import { PERMISSION_CATALOG } from '@modules/rbac/domain/roleDefinitions';
import { logger } from '@infrastructure/logger/winston.logger';

export class PermissionService {
  async seedCatalog(): Promise<number> {
    await permissionRepository.upsertMany(PERMISSION_CATALOG);
    const count = await permissionRepository.count();
    logger.info('Permission catalog seeded', { count });
    return count;
  }

  async listAll() {
    const permissions = await permissionRepository.findAll();

    const grouped = permissions.reduce<Record<string, typeof permissions>>((acc, perm) => {
      if (!acc[perm.module]) {
        acc[perm.module] = [];
      }
      acc[perm.module].push(perm);
      return acc;
    }, {});

    return {
      permissions: permissions.map((p) => ({
        slug: p.slug,
        name: p.name,
        module: p.module,
        description: p.description,
      })),
      grouped,
      total: permissions.length,
    };
  }
}

export const permissionService = new PermissionService();
