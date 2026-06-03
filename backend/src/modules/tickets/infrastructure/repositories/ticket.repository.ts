import { UpdateQuery } from 'mongoose';
import { TicketModel, ITicket } from '../models/ticket.model';
import { TicketCommentModel, ITicketComment } from '../models/ticketComment.model';
import { TicketFollowerModel, ITicketFollower } from '../models/ticketFollower.model';
import { TicketStatus, TaskPriority, TicketCategory } from '@shared/constants/enums';
import { ProjectModel } from '@modules/projects/infrastructure/models/project.model';

export interface TicketListQuery {
  organizationId: string;
  page: number;
  limit: number;
  projectId?: string;
  status?: TicketStatus[];
  priority?: TaskPriority;
  assigneeId?: string;
  reporterId?: string;
  search?: string;
}

export class TicketRepository {
  async create(data: Partial<ITicket>): Promise<ITicket> {
    return TicketModel.create(data);
  }

  async findById(id: string, organizationId: string): Promise<ITicket | null> {
    return TicketModel.findOne({ _id: id, organizationId })
      .populate('reporterId', 'firstName lastName email')
      .populate('assigneeId', 'firstName lastName email')
      .populate('projectId', 'name settings')
      .exec();
  }

  async findByOrganization(query: TicketListQuery): Promise<{ tickets: ITicket[]; total: number }> {
    const filter: Record<string, unknown> = { organizationId: query.organizationId };
    if (query.projectId) filter.projectId = query.projectId;
    if (query.status?.length) filter.status = { $in: query.status };
    if (query.priority) filter.priority = query.priority;
    if (query.assigneeId) filter.assigneeId = query.assigneeId;
    if (query.reporterId) filter.reporterId = query.reporterId;
    if (query.search) {
      filter.$or = [
        { title: { $regex: query.search, $options: 'i' } },
        { ticketNumber: { $regex: query.search, $options: 'i' } },
      ];
    }

    const skip = (query.page - 1) * query.limit;
    const [tickets, total] = await Promise.all([
      TicketModel.find(filter)
        .populate('reporterId', 'firstName lastName email')
        .populate('assigneeId', 'firstName lastName email')
        .populate('projectId', 'name')
        .sort({ updatedAt: -1 })
        .skip(skip)
        .limit(query.limit)
        .exec(),
      TicketModel.countDocuments(filter),
    ]);

    return { tickets, total };
  }

  async updateById(id: string, organizationId: string, data: UpdateQuery<ITicket>): Promise<ITicket | null> {
    return TicketModel.findOneAndUpdate({ _id: id, organizationId }, data, { new: true })
      .populate('reporterId', 'firstName lastName email')
      .populate('assigneeId', 'firstName lastName email')
      .exec();
  }

  async softDelete(id: string, organizationId: string): Promise<void> {
    await TicketModel.findOneAndUpdate({ _id: id, organizationId }, { deletedAt: new Date() }).exec();
  }

  async getNextTicketNumber(projectId: string, organizationId: string): Promise<string> {
    const project = await ProjectModel.findOne({ _id: projectId, organizationId }).select('settings.ticketPrefix').exec();
    const prefix = project?.settings?.ticketPrefix ?? 'TKT';

    const last = await TicketModel.findOne({ projectId, organizationId })
      .sort({ createdAt: -1 })
      .select('ticketNumber')
      .exec();

    if (!last?.ticketNumber) return `${prefix}-001`;

    const match = last.ticketNumber.match(new RegExp(`${prefix}-(\\d+)`));
    const nextNum = match ? parseInt(match[1], 10) + 1 : 1;
    return `${prefix}-${String(nextNum).padStart(3, '0')}`;
  }

  async createComment(data: Partial<ITicketComment>): Promise<ITicketComment> {
    return TicketCommentModel.create(data);
  }

  async findComments(ticketId: string, organizationId: string, includeInternal: boolean): Promise<ITicketComment[]> {
    const filter: Record<string, unknown> = { ticketId, organizationId };
    if (!includeInternal) filter.isInternal = false;

    return TicketCommentModel.find(filter)
      .populate('authorId', 'firstName lastName email')
      .sort({ createdAt: 1 })
      .exec();
  }

  async addFollower(data: Partial<ITicketFollower>): Promise<ITicketFollower> {
    return TicketFollowerModel.create(data);
  }

  async findFollowers(ticketId: string, organizationId: string): Promise<ITicketFollower[]> {
    return TicketFollowerModel.find({ ticketId, organizationId })
      .populate('userId', 'firstName lastName email')
      .exec();
  }

  async removeFollower(ticketId: string, userId: string, organizationId: string): Promise<void> {
    await TicketFollowerModel.deleteOne({ ticketId, userId, organizationId });
  }

  async isFollower(ticketId: string, userId: string, organizationId: string): Promise<boolean> {
    const count = await TicketFollowerModel.countDocuments({ ticketId, userId, organizationId });
    return count > 0;
  }
}

export const ticketRepository = new TicketRepository();
