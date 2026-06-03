import { Types } from 'mongoose';
import { TaskHistoryModel, ITaskHistory } from '../models/taskHistory.model';
import { TaskHistoryAction } from '@shared/constants/enums';

export interface CreateTaskHistoryInput {
  organizationId: string;
  taskId: string;
  actorId: string;
  action: TaskHistoryAction | string;
  field?: string;
  oldValue?: unknown;
  newValue?: unknown;
  metadata?: Record<string, unknown>;
}

export class TaskHistoryRepository {
  async create(input: CreateTaskHistoryInput): Promise<ITaskHistory> {
    return TaskHistoryModel.create({
      organizationId: new Types.ObjectId(input.organizationId),
      taskId: new Types.ObjectId(input.taskId),
      actorId: new Types.ObjectId(input.actorId),
      action: input.action,
      field: input.field ?? '',
      oldValue: input.oldValue ?? null,
      newValue: input.newValue ?? null,
      metadata: input.metadata ?? {},
    });
  }

  async findByTask(
    taskId: string,
    organizationId: string,
    options: { page: number; limit: number },
  ): Promise<{ items: ITaskHistory[]; total: number }> {
    const filter = { taskId, organizationId };
    const skip = (options.page - 1) * options.limit;
    const [items, total] = await Promise.all([
      TaskHistoryModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(options.limit).exec(),
      TaskHistoryModel.countDocuments(filter),
    ]);
    return { items, total };
  }
}

export const taskHistoryRepository = new TaskHistoryRepository();
