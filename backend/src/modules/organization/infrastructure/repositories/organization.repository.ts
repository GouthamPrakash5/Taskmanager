import crypto from 'crypto';
import { UpdateQuery } from 'mongoose';
import {
  OrganizationModel,
  IOrganization,
} from '@modules/organization/infrastructure/models/organization.model';

export class OrganizationRepository {
  async create(data: Partial<IOrganization>): Promise<IOrganization> {
    return OrganizationModel.create(data);
  }

  async findById(id: string): Promise<IOrganization | null> {
    return OrganizationModel.findById(id);
  }

  async findBySlug(slug: string): Promise<IOrganization | null> {
    return OrganizationModel.findOne({ slug });
  }

  async existsBySlug(slug: string): Promise<boolean> {
    const count = await OrganizationModel.countDocuments({ slug });
    return count > 0;
  }

  async updateById(id: string, data: UpdateQuery<IOrganization>): Promise<IOrganization | null> {
    return OrganizationModel.findByIdAndUpdate(id, data, { new: true });
  }
}

export const organizationRepository = new OrganizationRepository();

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export type { IOrganization };
