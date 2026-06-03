import { Types } from 'mongoose';
import { TaskTimeLogModel, ITaskTimeLog } from '../models/taskTimeLog.model';

export interface CreateTaskTimeLogInput {
  organizationId: string;
  taskId: string;
  userId: string;
  hours: number;
  description?: string;
  loggedAt?: Date;
}

export class TaskTimeLogRepository {
  async create(input: CreateTaskTimeLogInput): Promise<ITaskTimeLog> {
    return TaskTimeLogModel.create({
      organizationId: new Types.ObjectId(input.organizationId),
      taskId: new Types.ObjectId(input.taskId),
      userId: new Types.ObjectId(input.userId),
      hours: input.hours,
      description: input.description ?? '',
      loggedAt: input.loggedAt ?? new Date(),
    });
  }

  async findByTask(
    taskId: string,
    organizationId: string,
    options: { page: number; limit: number },
  ): Promise<{ items: ITaskTimeLog[]; total: number }> {
    const filter = { taskId, organizationId };
    const skip = (options.page - 1) * options.limit;
    const [items, total] = await Promise.all([
      TaskTimeLogModel.find(filter).sort({ loggedAt: -1 }).skip(skip).limit(options.limit).exec(),
      TaskTimeLogModel.countDocuments(filter),
    ]);
    return { items, total };
  }

  async sumHoursByTask(taskId: string, organizationId: string): Promise<number> {
    const result = await TaskTimeLogModel.aggregate([
      { $match: { taskId: new Types.ObjectId(taskId), organizationId: new Types.ObjectId(organizationId) } },
      { $group: { _id: null, total: { $sum: '$hours' } } },
    ]);
    return result[0]?.total ?? 0;
  }
}

export const taskTimeLogRepository = new TaskTimeLogRepository();
