import { UpdateQuery } from 'mongoose';
import { SprintModel, ISprint } from '../models/sprint.model';
import { SprintStatus } from '@shared/constants/enums';

export class SprintRepository {
  async create(data: Partial<ISprint>): Promise<ISprint> {
    return SprintModel.create(data);
  }

  async findById(id: string, organizationId: string): Promise<ISprint | null> {
    return SprintModel.findOne({ _id: id, organizationId }).populate('projectId', 'name settings').exec();
  }

  async findByProject(projectId: string, organizationId: string): Promise<ISprint[]> {
    return SprintModel.find({ projectId, organizationId }).sort({ startDate: -1 }).exec();
  }

  async findActiveByProject(projectId: string, organizationId: string): Promise<ISprint | null> {
    return SprintModel.findOne({ projectId, organizationId, status: SprintStatus.ACTIVE }).exec();
  }

  async updateById(id: string, organizationId: string, data: UpdateQuery<ISprint>): Promise<ISprint | null> {
    return SprintModel.findOneAndUpdate({ _id: id, organizationId }, data, { new: true }).exec();
  }

  async deactivateActiveSprint(projectId: string, organizationId: string, excludeId?: string): Promise<void> {
    const filter: Record<string, unknown> = {
      projectId,
      organizationId,
      status: SprintStatus.ACTIVE,
    };
    if (excludeId) filter._id = { $ne: excludeId };

    await SprintModel.updateMany(filter, {
      status: SprintStatus.COMPLETED,
      completedAt: new Date(),
    });
  }

  async softDelete(id: string, organizationId: string): Promise<ISprint | null> {
    return SprintModel.findOneAndUpdate({ _id: id, organizationId }, { deletedAt: new Date() }, { new: true }).exec();
  }
}

export const sprintRepository = new SprintRepository();
