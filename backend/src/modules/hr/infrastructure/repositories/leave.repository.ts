import { UpdateQuery } from 'mongoose';
import { LeaveModel, ILeave } from '../models/leave.model';
import { LeaveStatus, LeaveType } from '@shared/constants/enums';

export interface LeaveListQuery {
  organizationId: string;
  page: number;
  limit: number;
  userId?: string;
  status?: LeaveStatus;
  approverId?: string;
}

export class LeaveRepository {
  async create(data: Partial<ILeave>): Promise<ILeave> {
    return LeaveModel.create(data);
  }

  async findById(id: string, organizationId: string): Promise<ILeave | null> {
    return LeaveModel.findOne({ _id: id, organizationId })
      .populate('userId', 'firstName lastName email')
      .populate('approverId', 'firstName lastName email')
      .exec();
  }

  async findByOrganization(query: LeaveListQuery): Promise<{ items: ILeave[]; total: number }> {
    const filter: Record<string, unknown> = { organizationId: query.organizationId };
    if (query.userId) filter.userId = query.userId;
    if (query.status) filter.status = query.status;
    if (query.approverId) filter.approverId = query.approverId;

    const skip = (query.page - 1) * query.limit;
    const [items, total] = await Promise.all([
      LeaveModel.find(filter)
        .populate('userId', 'firstName lastName email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(query.limit)
        .exec(),
      LeaveModel.countDocuments(filter),
    ]);
    return { items, total };
  }

  async updateById(id: string, organizationId: string, data: UpdateQuery<ILeave>): Promise<ILeave | null> {
    return LeaveModel.findOneAndUpdate({ _id: id, organizationId }, data, { new: true })
      .populate('userId', 'firstName lastName email')
      .exec();
  }

  async sumApprovedDays(userId: string, organizationId: string, type: LeaveType, year: number): Promise<number> {
    const start = new Date(Date.UTC(year, 0, 1));
    const end = new Date(Date.UTC(year, 11, 31, 23, 59, 59));

    const leaves = await LeaveModel.find({
      userId,
      organizationId,
      type,
      status: LeaveStatus.APPROVED,
      startDate: { $gte: start, $lte: end },
    }).exec();

    return leaves.reduce((sum, l) => sum + l.days, 0);
  }
}

export const leaveRepository = new LeaveRepository();
