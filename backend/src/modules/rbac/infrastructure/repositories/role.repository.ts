import { UpdateQuery } from 'mongoose';
import { IRole, RoleModel } from '@modules/rbac/infrastructure/models/role.model';

export interface RoleListQuery {
  organizationId: string;
  page: number;
  limit: number;
  search?: string;
}

export class RoleRepository {
  async create(data: Partial<IRole>): Promise<IRole> {
    return RoleModel.create(data);
  }

  async findById(id: string, organizationId?: string): Promise<IRole | null> {
    const filter: Record<string, unknown> = { _id: id };
    if (organizationId) {
      filter.organizationId = organizationId;
    }
    return RoleModel.findOne(filter).exec();
  }

  async findByOrgAndSlug(organizationId: string, slug: string): Promise<IRole | null> {
    return RoleModel.findOne({ organizationId, slug }).exec();
  }

  async findByOrganization(query: RoleListQuery): Promise<{ roles: IRole[]; total: number }> {
    const filter: Record<string, unknown> = { organizationId: query.organizationId };

    if (query.search) {
      filter.$or = [
        { name: { $regex: query.search, $options: 'i' } },
        { slug: { $regex: query.search, $options: 'i' } },
      ];
    }

    const skip = (query.page - 1) * query.limit;

    const [roles, total] = await Promise.all([
      RoleModel.find(filter).sort({ isSystem: -1, name: 1 }).skip(skip).limit(query.limit).exec(),
      RoleModel.countDocuments(filter),
    ]);

    return { roles, total };
  }

  async findAllByOrganization(organizationId: string): Promise<IRole[]> {
    return RoleModel.find({ organizationId }).sort({ isSystem: -1, name: 1 }).exec();
  }

  async updateById(id: string, organizationId: string, data: UpdateQuery<IRole>): Promise<IRole | null> {
    return RoleModel.findOneAndUpdate({ _id: id, organizationId }, data, { new: true }).exec();
  }

  async deleteById(id: string, organizationId: string): Promise<IRole | null> {
    return RoleModel.findOneAndDelete({ _id: id, organizationId, isSystem: false }).exec();
  }

  async countUsersWithRole(roleId: string): Promise<number> {
    const { UserModel } = await import('@modules/users/infrastructure/models/user.model');
    return UserModel.countDocuments({ roleId, isActive: true });
  }
}

export const roleRepository = new RoleRepository();

export type { IRole };
