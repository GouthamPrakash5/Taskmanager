import { UpdateQuery } from 'mongoose';
import { TaskModel, ITask } from '../models/task.model';
import { SubtaskModel, ISubtask } from '../models/subtask.model';
import { TaskCommentModel, ITaskComment } from '../models/taskComment.model';
import { TaskPriority, TaskStatus } from '@shared/constants/enums';
import { ProjectModel } from '@modules/projects/infrastructure/models/project.model';

export interface TaskListQuery {
  organizationId: string;
  page: number;
  limit: number;
  projectId?: string;
  sprintId?: string;
  assigneeId?: string;
  status?: TaskStatus[];
  priority?: TaskPriority;
  search?: string;
  isOverdue?: boolean;
  assigneeOnly?: string;
}

export class TaskRepository {
  async create(data: Partial<ITask>): Promise<ITask> {
    return TaskModel.create(data);
  }

  async findById(id: string, organizationId: string): Promise<ITask | null> {
    return TaskModel.findOne({ _id: id, organizationId })
      .populate('assigneeId', 'firstName lastName email')
      .populate('reporterId', 'firstName lastName email')
      .populate('projectId', 'name settings')
      .populate('sprintId', 'name status')
      .exec();
  }

  async findBySprint(sprintId: string, organizationId: string): Promise<ITask[]> {
    return TaskModel.find({ sprintId, organizationId }).exec();
  }

  async findBacklog(
    projectId: string,
    organizationId: string,
    page: number,
    limit: number,
  ): Promise<{ tasks: ITask[]; total: number }> {
    const filter = { organizationId, projectId, sprintId: null };
    const skip = (page - 1) * limit;
    const [tasks, total] = await Promise.all([
      TaskModel.find(filter).sort({ position: 1, updatedAt: -1 }).skip(skip).limit(limit).exec(),
      TaskModel.countDocuments(filter),
    ]);
    return { tasks, total };
  }

  async findByOrganization(query: TaskListQuery): Promise<{ tasks: ITask[]; total: number }> {
    const filter: Record<string, unknown> = { organizationId: query.organizationId };

    if (query.projectId) filter.projectId = query.projectId;
    if (query.sprintId) filter.sprintId = query.sprintId;
    if (query.assigneeId) filter.assigneeId = query.assigneeId;
    if (query.assigneeOnly) filter.assigneeId = query.assigneeOnly;
    if (query.status?.length) filter.status = { $in: query.status };
    if (query.priority) filter.priority = query.priority;
    if (query.isOverdue) filter.isOverdue = true;
    if (query.search) {
      filter.$or = [
        { title: { $regex: query.search, $options: 'i' } },
        { taskId: { $regex: query.search, $options: 'i' } },
        { description: { $regex: query.search, $options: 'i' } },
      ];
    }

    const skip = (query.page - 1) * query.limit;
    const [tasks, total] = await Promise.all([
      TaskModel.find(filter)
        .populate('assigneeId', 'firstName lastName email')
        .populate('projectId', 'name')
        .sort({ updatedAt: -1 })
        .skip(skip)
        .limit(query.limit)
        .exec(),
      TaskModel.countDocuments(filter),
    ]);

    return { tasks, total };
  }

  async updateById(id: string, organizationId: string, data: UpdateQuery<ITask>): Promise<ITask | null> {
    return TaskModel.findOneAndUpdate({ _id: id, organizationId }, data, { new: true })
      .populate('assigneeId', 'firstName lastName email')
      .populate('reporterId', 'firstName lastName email')
      .exec();
  }

  async softDelete(id: string, organizationId: string): Promise<ITask | null> {
    return TaskModel.findOneAndUpdate({ _id: id, organizationId }, { deletedAt: new Date() }, { new: true }).exec();
  }

  async getNextTaskId(projectId: string, organizationId: string): Promise<string> {
    const project = await ProjectModel.findOne({ _id: projectId, organizationId }).select('settings.taskPrefix').exec();
    const prefix = project?.settings?.taskPrefix ?? 'TASK';

    const last = await TaskModel.findOne({ projectId, organizationId })
      .sort({ createdAt: -1 })
      .select('taskId')
      .exec();

    if (!last?.taskId) {
      return `${prefix}-001`;
    }

    const match = last.taskId.match(new RegExp(`${prefix}-(\\d+)`));
    const nextNum = match ? parseInt(match[1], 10) + 1 : 1;
    return `${prefix}-${String(nextNum).padStart(3, '0')}`;
  }

  async getMaxPosition(organizationId: string, projectId: string, status: TaskStatus, sprintId?: string | null): Promise<number> {
    const filter: Record<string, unknown> = { organizationId, projectId, status };
    if (sprintId) filter.sprintId = sprintId;
    else filter.sprintId = null;

    const last = await TaskModel.findOne(filter).sort({ position: -1 }).select('position').exec();
    return last ? last.position + 1 : 0;
  }

  async countBySprint(sprintId: string, organizationId: string): Promise<{ total: number; completed: number; totalPoints: number; completedPoints: number }> {
    const tasks = await TaskModel.find({ sprintId, organizationId }).select('status storyPoints').exec();
    const completed = tasks.filter((t) => t.status === TaskStatus.DONE).length;
    const totalPoints = tasks.reduce((s, t) => s + (t.storyPoints ?? 0), 0);
    const completedPoints = tasks
      .filter((t) => t.status === TaskStatus.DONE)
      .reduce((s, t) => s + (t.storyPoints ?? 0), 0);
    return { total: tasks.length, completed, totalPoints, completedPoints };
  }

  // Subtasks
  async createSubtask(data: Partial<ISubtask>): Promise<ISubtask> {
    return SubtaskModel.create(data);
  }

  async findSubtasks(taskId: string, organizationId: string): Promise<ISubtask[]> {
    return SubtaskModel.find({ taskId, organizationId }).sort({ position: 1 }).exec();
  }

  async findSubtaskById(id: string, organizationId: string): Promise<ISubtask | null> {
    return SubtaskModel.findOne({ _id: id, organizationId }).exec();
  }

  async updateSubtask(id: string, organizationId: string, data: UpdateQuery<ISubtask>): Promise<ISubtask | null> {
    return SubtaskModel.findOneAndUpdate({ _id: id, organizationId }, data, { new: true }).exec();
  }

  async softDeleteSubtask(id: string, organizationId: string): Promise<void> {
    await SubtaskModel.findOneAndUpdate({ _id: id, organizationId }, { deletedAt: new Date() }).exec();
  }

  // Comments
  async createComment(data: Partial<ITaskComment>): Promise<ITaskComment> {
    return TaskCommentModel.create(data);
  }

  async findComments(taskId: string, organizationId: string): Promise<ITaskComment[]> {
    return TaskCommentModel.find({ taskId, organizationId })
      .populate('authorId', 'firstName lastName email avatar')
      .sort({ createdAt: -1 })
      .exec();
  }
}

export const taskRepository = new TaskRepository();
