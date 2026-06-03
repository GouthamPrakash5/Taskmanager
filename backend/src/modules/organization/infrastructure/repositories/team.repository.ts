import { UpdateQuery, Types } from 'mongoose';
import { TeamModel, ITeam } from '../models/team.model';

export interface TeamListQuery {
  organizationId: string;
  page: number;
  limit: number;
  search?: string;
  departmentId?: string;
  isActive?: boolean;
}

export class TeamRepository {
  async create(data: Partial<ITeam>): Promise<ITeam> {
    return TeamModel.create(data);
  }

  async findById(id: string, organizationId: string): Promise<ITeam | null> {
    return TeamModel.findOne({ _id: id, organizationId })
      .populate('departmentId', 'name code')
      .populate('leadId', 'firstName lastName email')
      .populate('memberIds', 'firstName lastName email roleSlug avatar')
      .exec();
  }

  async findByOrganization(query: TeamListQuery): Promise<{ items: ITeam[]; total: number }> {
    const filter: Record<string, unknown> = { organizationId: query.organizationId };
    if (query.departmentId) filter.departmentId = query.departmentId;
    if (query.isActive !== undefined) filter.isActive = query.isActive;
    if (query.search) filter.name = { $regex: query.search, $options: 'i' };

    const skip = (query.page - 1) * query.limit;
    const [items, total] = await Promise.all([
      TeamModel.find(filter)
        .populate('departmentId', 'name code')
        .populate('leadId', 'firstName lastName email')
        .sort({ name: 1 })
        .skip(skip)
        .limit(query.limit)
        .exec(),
      TeamModel.countDocuments(filter),
    ]);

    return { items, total };
  }

  async updateById(id: string, organizationId: string, data: UpdateQuery<ITeam>): Promise<ITeam | null> {
    return TeamModel.findOneAndUpdate({ _id: id, organizationId }, data, { new: true })
      .populate('departmentId', 'name code')
      .populate('leadId', 'firstName lastName email')
      .populate('memberIds', 'firstName lastName email roleSlug')
      .exec();
  }

  async softDelete(id: string, organizationId: string): Promise<ITeam | null> {
    return TeamModel.findOneAndUpdate(
      { _id: id, organizationId },
      { deletedAt: new Date(), isActive: false },
      { new: true },
    ).exec();
  }

  async addMembers(id: string, organizationId: string, memberIds: string[]): Promise<ITeam | null> {
    return TeamModel.findOneAndUpdate(
      { _id: id, organizationId },
      { $addToSet: { memberIds: { $each: memberIds.map((m) => new Types.ObjectId(m)) } } },
      { new: true },
    )
      .populate('memberIds', 'firstName lastName email roleSlug')
      .exec();
  }

  async removeMember(id: string, organizationId: string, userId: string): Promise<ITeam | null> {
    return TeamModel.findOneAndUpdate(
      { _id: id, organizationId },
      { $pull: { memberIds: new Types.ObjectId(userId) } },
      { new: true },
    )
      .populate('memberIds', 'firstName lastName email roleSlug')
      .exec();
  }

  async existsByName(organizationId: string, departmentId: string, name: string, excludeId?: string): Promise<boolean> {
    const filter: Record<string, unknown> = {
      organizationId,
      departmentId,
      name: { $regex: new RegExp(`^${name}$`, 'i') },
    };
    if (excludeId) filter._id = { $ne: excludeId };
    return (await TeamModel.countDocuments(filter)) > 0;
  }
}

export const teamRepository = new TeamRepository();
