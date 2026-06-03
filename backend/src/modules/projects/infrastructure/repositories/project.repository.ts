import { UpdateQuery } from 'mongoose';
import { ProjectModel, IProject } from '../models/project.model';
import { ProjectMemberModel, IProjectMember } from '../models/projectMember.model';
import { ProjectStatus } from '@shared/constants/enums';

export interface ProjectListQuery {
  organizationId: string;
  page: number;
  limit: number;
  search?: string;
  status?: ProjectStatus;
  teamLeadId?: string;
  clientId?: string;
  userId?: string;
}

export class ProjectRepository {
  async create(data: Partial<IProject>): Promise<IProject> {
    return ProjectModel.create(data);
  }

  async findById(id: string, organizationId: string): Promise<IProject | null> {
    return ProjectModel.findOne({ _id: id, organizationId })
      .populate('teamLeadId', 'firstName lastName email roleSlug')
      .populate('clientId', 'firstName lastName email')
      .populate('createdBy', 'firstName lastName email')
      .exec();
  }

  async findByOrganization(query: ProjectListQuery): Promise<{ projects: IProject[]; total: number }> {
    const filter: Record<string, unknown> = { organizationId: query.organizationId };

    if (query.status) filter.status = query.status;
    if (query.teamLeadId) filter.teamLeadId = query.teamLeadId;
    if (query.clientId) filter.clientId = query.clientId;
    if (query.search) {
      filter.$or = [
        { name: { $regex: query.search, $options: 'i' } },
        { description: { $regex: query.search, $options: 'i' } },
      ];
    }

    if (query.userId) {
      const memberships = await ProjectMemberModel.find({
        organizationId: query.organizationId,
        userId: query.userId,
      }).select('projectId');
      filter._id = { $in: memberships.map((m) => m.projectId) };
    }

    const skip = (query.page - 1) * query.limit;
    const [projects, total] = await Promise.all([
      ProjectModel.find(filter)
        .populate('teamLeadId', 'firstName lastName email')
        .populate('clientId', 'firstName lastName email')
        .sort({ updatedAt: -1 })
        .skip(skip)
        .limit(query.limit)
        .exec(),
      ProjectModel.countDocuments(filter),
    ]);

    return { projects, total };
  }

  async updateById(id: string, organizationId: string, data: UpdateQuery<IProject>): Promise<IProject | null> {
    return ProjectModel.findOneAndUpdate({ _id: id, organizationId }, data, { new: true })
      .populate('teamLeadId', 'firstName lastName email')
      .populate('clientId', 'firstName lastName email')
      .exec();
  }

  async softDelete(id: string, organizationId: string): Promise<IProject | null> {
    return ProjectModel.findOneAndUpdate({ _id: id, organizationId }, { deletedAt: new Date() }, { new: true }).exec();
  }

  async addMember(data: Partial<IProjectMember>): Promise<IProjectMember> {
    return ProjectMemberModel.create(data);
  }

  async findMembers(projectId: string, organizationId: string): Promise<IProjectMember[]> {
    return ProjectMemberModel.find({ projectId, organizationId })
      .populate('userId', 'firstName lastName email roleSlug avatar')
      .exec();
  }

  async findMember(projectId: string, userId: string, organizationId: string): Promise<IProjectMember | null> {
    return ProjectMemberModel.findOne({ projectId, userId, organizationId }).exec();
  }

  async updateMemberRole(
    projectId: string,
    userId: string,
    organizationId: string,
    role: IProjectMember['role'],
  ): Promise<IProjectMember | null> {
    return ProjectMemberModel.findOneAndUpdate({ projectId, userId, organizationId }, { role }, { new: true })
      .populate('userId', 'firstName lastName email roleSlug')
      .exec();
  }

  async removeMember(projectId: string, userId: string, organizationId: string): Promise<void> {
    await ProjectMemberModel.deleteOne({ projectId, userId, organizationId });
  }

  async isMember(projectId: string, userId: string, organizationId: string): Promise<boolean> {
    const count = await ProjectMemberModel.countDocuments({ projectId, userId, organizationId });
    return count > 0;
  }
}

export const projectRepository = new ProjectRepository();
