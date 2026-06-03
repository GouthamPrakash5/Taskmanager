import { IPermission, PermissionModel } from '@modules/rbac/infrastructure/models/permission.model';
import { Permission } from '@shared/constants/permissions';

export class PermissionRepository {
  async upsertMany(
    permissions: { slug: string; name: string; module: string; description: string }[],
  ): Promise<void> {
    const ops = permissions.map((p) => ({
      updateOne: {
        filter: { slug: p.slug },
        update: { $set: p },
        upsert: true,
      },
    }));

    if (ops.length > 0) {
      await PermissionModel.bulkWrite(ops);
    }
  }

  async findAll(): Promise<IPermission[]> {
    return PermissionModel.find().sort({ module: 1, slug: 1 }).exec();
  }

  async findBySlug(slug: string): Promise<IPermission | null> {
    return PermissionModel.findOne({ slug }).exec();
  }

  async findBySlugs(slugs: Permission[]): Promise<IPermission[]> {
    return PermissionModel.find({ slug: { $in: slugs } }).exec();
  }

  async count(): Promise<number> {
    return PermissionModel.countDocuments();
  }
}

export const permissionRepository = new PermissionRepository();
