import { Types } from 'mongoose';
import { taskRepository } from '@modules/tasks/infrastructure/repositories/task.repository';
import { taskHistoryRepository } from '@modules/tasks/infrastructure/repositories/taskHistory.repository';
import { taskTimeLogRepository } from '@modules/tasks/infrastructure/repositories/taskTimeLog.repository';
import { projectRepository } from '@modules/projects/infrastructure/repositories/project.repository';
import { sprintRepository } from '@modules/sprints/infrastructure/repositories/sprint.repository';
import { userRepository } from '@modules/users/infrastructure/repositories/user.repository';
import { ITask } from '@modules/tasks/infrastructure/models/task.model';
import { auditService } from '@modules/audit/application/services/audit.service';
import { accessControlService } from '@modules/rbac/application/services/accessControl.service';
import { AuthenticatedUser } from '@shared/types/common.types';
import { AuthorizationError, NotFoundError, ValidationError } from '@shared/errors/AppError';
import { AuditAction, TaskHistoryAction, TaskPriority, TaskStatus } from '@shared/constants/enums';
import { Permissions } from '@shared/constants/permissions';
import { buildPaginationMeta } from '@shared/utils/pagination';

export interface CreateTaskInput {
  title: string;
  description?: string;
  acceptanceCriteria?: string[];
  projectId: string;
  sprintId?: string;
  assigneeId?: string;
  priority?: TaskPriority;
  startDate?: string;
  dueDate?: string;
  estimateHours?: number;
  storyPoints?: number;
  tags?: string[];
}

export interface UpdateTaskInput {
  title?: string;
  description?: string;
  acceptanceCriteria?: string[];
  sprintId?: string | null;
  assigneeId?: string | null;
  priority?: TaskPriority;
  startDate?: string | null;
  dueDate?: string | null;
  estimateHours?: number;
  storyPoints?: number;
  tags?: string[];
  status?: TaskStatus;
}

export interface MoveTaskInput {
  status: TaskStatus;
  position: number;
  sprintId?: string | null;
}

export class TaskService {
  private extractObjectId(ref: Types.ObjectId | { _id?: { toString(): string } } | null | undefined): string {
    if (!ref) return '';
    if (typeof ref === 'object' && '_id' in ref && ref._id) return ref._id.toString();
    return ref.toString();
  }

  private formatUserRef(u: unknown) {
    if (!u || typeof u !== 'object' || !('_id' in (u as object))) return null;
    const user = u as { _id: { toString(): string }; firstName: string; lastName: string; email: string };
    return { id: user._id.toString(), firstName: user.firstName, lastName: user.lastName, email: user.email };
  }

  private formatTask(task: ITask) {
    return {
      id: task._id.toString(),
      taskId: task.taskId,
      title: task.title,
      description: task.description,
      acceptanceCriteria: task.acceptanceCriteria,
      projectId: this.extractObjectId(task.projectId),
      sprintId: task.sprintId ? this.extractObjectId(task.sprintId) : null,
      assigneeId: task.assigneeId ? this.extractObjectId(task.assigneeId) : null,
      assignee: this.formatUserRef(task.assigneeId),
      assigneeName: task.assigneeName,
      reporterId: task.reporterId.toString(),
      reporter: this.formatUserRef(task.reporterId),
      status: task.status,
      priority: task.priority,
      startDate: task.startDate,
      dueDate: task.dueDate,
      estimateHours: task.estimateHours,
      loggedHours: task.loggedHours,
      storyPoints: task.storyPoints,
      tags: task.tags,
      position: task.position,
      isOverdue: task.isOverdue,
      completedAt: task.completedAt,
      createdAt: task.createdAt,
      updatedAt: task.updatedAt,
    };
  }

  private async assertTaskAccess(task: ITask, actor: AuthenticatedUser, requireUpdate = false) {
    const organizationId = task.organizationId.toString();
    const canReadAll = accessControlService.hasPermission(actor, Permissions.TASKS_READ_ALL);
    const canReadAssigned = accessControlService.hasPermission(actor, Permissions.TASKS_READ_ASSIGNED);
    const isAssignee = task.assigneeId?.toString() === actor.id;
    const isReporter = task.reporterId.toString() === actor.id;
    const isMember = await projectRepository.isMember(this.extractObjectId(task.projectId), actor.id, organizationId);

    if (requireUpdate) {
      const canUpdateAll = accessControlService.hasPermission(actor, Permissions.TASKS_UPDATE);
      const canUpdateAssigned = accessControlService.hasPermission(actor, Permissions.TASKS_UPDATE_ASSIGNED);
      if (canUpdateAll || (canUpdateAssigned && (isAssignee || isReporter || isMember))) return;
      throw new AuthorizationError();
    }

    if (canReadAll || (canReadAssigned && (isAssignee || isReporter || isMember))) return;
    throw new AuthorizationError();
  }

  private async recordHistory(
    organizationId: string,
    taskId: string,
    actorId: string,
    action: TaskHistoryAction,
    field?: string,
    oldValue?: unknown,
    newValue?: unknown,
  ) {
    await taskHistoryRepository.create({
      organizationId,
      taskId,
      actorId,
      action,
      field,
      oldValue,
      newValue,
    });
  }

  private async refreshSprintMetrics(sprintId: string | null | undefined, organizationId: string) {
    if (!sprintId) return;
    const counts = await taskRepository.countBySprint(sprintId, organizationId);
    await sprintRepository.updateById(sprintId, organizationId, {
      metrics: {
        totalTasks: counts.total,
        completedTasks: counts.completed,
        totalStoryPoints: counts.totalPoints,
        completedStoryPoints: counts.completedPoints,
      },
    });
  }

  async list(organizationId: string, actor: AuthenticatedUser, page: number, limit: number, filters: {
    projectId?: string;
    sprintId?: string;
    assigneeId?: string;
    status?: TaskStatus[];
    priority?: TaskPriority;
    search?: string;
    isOverdue?: boolean;
  }) {
    const canReadAll = accessControlService.hasPermission(actor, Permissions.TASKS_READ_ALL);
    if (!canReadAll && !accessControlService.hasPermission(actor, Permissions.TASKS_READ_ASSIGNED)) {
      throw new AuthorizationError();
    }

    const { tasks, total } = await taskRepository.findByOrganization({
      organizationId,
      page,
      limit,
      ...filters,
      assigneeOnly: canReadAll ? undefined : actor.id,
    });

    return { tasks: tasks.map((t) => this.formatTask(t)), meta: buildPaginationMeta(total, page, limit) };
  }

  async listMy(organizationId: string, actor: AuthenticatedUser, page: number, limit: number) {
    if (!accessControlService.hasPermission(actor, Permissions.TASKS_READ_ASSIGNED)) {
      throw new AuthorizationError();
    }

    const { tasks, total } = await taskRepository.findByOrganization({
      organizationId,
      page,
      limit,
      assigneeId: actor.id,
    });

    return { tasks: tasks.map((t) => this.formatTask(t)), meta: buildPaginationMeta(total, page, limit) };
  }

  async getById(id: string, organizationId: string, actor: AuthenticatedUser) {
    const task = await taskRepository.findById(id, organizationId);
    if (!task) throw new NotFoundError('Task');
    await this.assertTaskAccess(task, actor);
    return this.formatTask(task);
  }

  async create(organizationId: string, input: CreateTaskInput, actor: AuthenticatedUser) {
    if (!accessControlService.hasPermission(actor, Permissions.TASKS_CREATE)) {
      throw new AuthorizationError();
    }

    const project = await projectRepository.findById(input.projectId, organizationId);
    if (!project) throw new NotFoundError('Project');

    if (input.sprintId) {
      const sprint = await sprintRepository.findById(input.sprintId, organizationId);
      if (!sprint) {
        throw new ValidationError('Invalid sprint', [{ field: 'sprintId', message: 'Sprint not found for project' }]);
      }
      const sprintProjectId =
        typeof sprint.projectId === 'string'
          ? sprint.projectId
          : sprint.projectId && typeof sprint.projectId === 'object' && '_id' in sprint.projectId
            ? (sprint.projectId as { _id: { toString(): string } })._id.toString()
            : String(sprint.projectId);
      if (sprintProjectId !== input.projectId) {
        throw new ValidationError('Invalid sprint', [{ field: 'sprintId', message: 'Sprint not found for project' }]);
      }
    }

    let assigneeName = '';
    if (input.assigneeId) {
      const assignee = await userRepository.findById(input.assigneeId, organizationId);
      if (!assignee) {
        throw new ValidationError('Invalid assignee', [{ field: 'assigneeId', message: 'User not found' }]);
      }
      assigneeName = `${assignee.firstName} ${assignee.lastName}`;
    }

    const taskId = await taskRepository.getNextTaskId(input.projectId, organizationId);
    const position = await taskRepository.getMaxPosition(organizationId, input.projectId, TaskStatus.TODO, input.sprintId);

    const task = await taskRepository.create({
      organizationId: organizationId as unknown as Types.ObjectId,
      taskId,
      title: input.title,
      description: input.description ?? '',
      acceptanceCriteria: input.acceptanceCriteria ?? [],
      projectId: input.projectId as unknown as Types.ObjectId,
      sprintId: (input.sprintId ?? null) as unknown as Types.ObjectId | null,
      assigneeId: (input.assigneeId ?? null) as unknown as Types.ObjectId | null,
      assigneeName,
      reporterId: actor.id as unknown as Types.ObjectId,
      priority: input.priority ?? TaskPriority.MEDIUM,
      startDate: input.startDate ? new Date(input.startDate) : null,
      dueDate: input.dueDate ? new Date(input.dueDate) : null,
      estimateHours: input.estimateHours ?? 0,
      storyPoints: input.storyPoints ?? 0,
      tags: input.tags ?? [],
      position,
      createdBy: actor.id as unknown as Types.ObjectId,
    });

    await this.refreshSprintMetrics(input.sprintId, organizationId);

    await auditService.log({
      organizationId,
      actorId: actor.id,
      actorEmail: actor.email,
      action: AuditAction.CREATE,
      resource: 'tasks',
      resourceId: task._id.toString(),
    });

    await this.recordHistory(organizationId, task._id.toString(), actor.id, TaskHistoryAction.CREATED);

    return this.formatTask(task);
  }

  async update(id: string, organizationId: string, input: UpdateTaskInput, actor: AuthenticatedUser) {
    const task = await taskRepository.findById(id, organizationId);
    if (!task) throw new NotFoundError('Task');
    await this.assertTaskAccess(task, actor, true);

    const prevStatus = task.status;
    const prevAssigneeId = task.assigneeId?.toString() ?? null;
    const prevSprintId = task.sprintId ? this.extractObjectId(task.sprintId) : undefined;

    let assigneeName = task.assigneeName;
    if (input.assigneeId !== undefined) {
      if (input.assigneeId) {
        const assignee = await userRepository.findById(input.assigneeId, organizationId);
        if (!assignee) throw new ValidationError('Invalid assignee', [{ field: 'assigneeId', message: 'User not found' }]);
        assigneeName = `${assignee.firstName} ${assignee.lastName}`;
      } else {
        assigneeName = '';
      }
    }

    const updated = await taskRepository.updateById(id, organizationId, {
      ...input,
      assigneeName,
      ...(input.startDate !== undefined ? { startDate: input.startDate ? new Date(input.startDate) : null } : {}),
      ...(input.dueDate !== undefined ? { dueDate: input.dueDate ? new Date(input.dueDate) : null } : {}),
      ...(input.status === TaskStatus.DONE ? { completedAt: new Date() } : {}),
    });

    await this.refreshSprintMetrics(prevSprintId, organizationId);
    if (input.sprintId !== undefined) await this.refreshSprintMetrics(input.sprintId ?? undefined, organizationId);

    await auditService.log({
      organizationId,
      actorId: actor.id,
      actorEmail: actor.email,
      action: AuditAction.UPDATE,
      resource: 'tasks',
      resourceId: id,
    });

    if (input.status && input.status !== prevStatus) {
      await this.recordHistory(organizationId, id, actor.id, TaskHistoryAction.STATUS_CHANGED, 'status', prevStatus, input.status);
    }
    if (input.assigneeId !== undefined && (input.assigneeId ?? null) !== prevAssigneeId) {
      await this.recordHistory(organizationId, id, actor.id, TaskHistoryAction.ASSIGNED, 'assigneeId', prevAssigneeId, input.assigneeId);
    }

    return this.formatTask(updated!);
  }

  async updateStatus(id: string, organizationId: string, status: TaskStatus, actor: AuthenticatedUser) {
    return this.update(id, organizationId, { status }, actor);
  }

  async move(id: string, organizationId: string, input: MoveTaskInput, actor: AuthenticatedUser) {
    const task = await taskRepository.findById(id, organizationId);
    if (!task) throw new NotFoundError('Task');
    await this.assertTaskAccess(task, actor, true);

    const prevStatus = task.status;
    const prevSprintId = task.sprintId ? this.extractObjectId(task.sprintId) : undefined;

    const updated = await taskRepository.updateById(id, organizationId, {
      status: input.status,
      position: input.position,
      sprintId: input.sprintId !== undefined ? input.sprintId : task.sprintId,
      ...(input.status === TaskStatus.DONE ? { completedAt: new Date() } : {}),
    });

    await this.refreshSprintMetrics(prevSprintId, organizationId);
    if (input.sprintId) await this.refreshSprintMetrics(input.sprintId, organizationId);

    if (input.status !== prevStatus) {
      await this.recordHistory(organizationId, id, actor.id, TaskHistoryAction.STATUS_CHANGED, 'status', prevStatus, input.status);
    }

    return this.formatTask(updated!);
  }

  async delete(id: string, organizationId: string, actor: AuthenticatedUser) {
    if (!accessControlService.hasPermission(actor, Permissions.TASKS_DELETE)) {
      throw new AuthorizationError();
    }

    const task = await taskRepository.findById(id, organizationId);
    if (!task) throw new NotFoundError('Task');

    const sprintId = task.sprintId ? this.extractObjectId(task.sprintId) : undefined;
    await taskRepository.softDelete(id, organizationId);
    await this.refreshSprintMetrics(sprintId, organizationId);

    await auditService.log({
      organizationId,
      actorId: actor.id,
      actorEmail: actor.email,
      action: AuditAction.DELETE,
      resource: 'tasks',
      resourceId: id,
    });
  }

  async assign(id: string, organizationId: string, assigneeId: string, actor: AuthenticatedUser) {
    if (!accessControlService.hasPermission(actor, Permissions.TASKS_ASSIGN)) {
      throw new AuthorizationError();
    }
    return this.update(id, organizationId, { assigneeId }, actor);
  }

  // Subtasks
  async listSubtasks(taskId: string, organizationId: string, actor: AuthenticatedUser) {
    const task = await taskRepository.findById(taskId, organizationId);
    if (!task) throw new NotFoundError('Task');
    await this.assertTaskAccess(task, actor);

    const subtasks = await taskRepository.findSubtasks(taskId, organizationId);
    return subtasks.map((s) => ({
      id: s._id.toString(),
      title: s.title,
      isCompleted: s.isCompleted,
      assigneeId: s.assigneeId?.toString() ?? null,
      position: s.position,
    }));
  }

  async createSubtask(taskId: string, organizationId: string, title: string, actor: AuthenticatedUser) {
    const task = await taskRepository.findById(taskId, organizationId);
    if (!task) throw new NotFoundError('Task');
    await this.assertTaskAccess(task, actor, true);

    const subtasks = await taskRepository.findSubtasks(taskId, organizationId);
    const subtask = await taskRepository.createSubtask({
      organizationId: organizationId as unknown as Types.ObjectId,
      taskId: task._id,
      title,
      position: subtasks.length,
    });

    return { id: subtask._id.toString(), title: subtask.title, isCompleted: subtask.isCompleted, position: subtask.position };
  }

  async updateSubtask(subtaskId: string, organizationId: string, data: { title?: string; isCompleted?: boolean }, actor: AuthenticatedUser) {
    const subtask = await taskRepository.findSubtaskById(subtaskId, organizationId);
    if (!subtask) throw new NotFoundError('Subtask');

    const task = await taskRepository.findById(subtask.taskId.toString(), organizationId);
    if (!task) throw new NotFoundError('Task');
    await this.assertTaskAccess(task, actor, true);

    const updated = await taskRepository.updateSubtask(subtaskId, organizationId, data);
    return { id: updated!._id.toString(), title: updated!.title, isCompleted: updated!.isCompleted, position: updated!.position };
  }

  async deleteSubtask(subtaskId: string, organizationId: string, actor: AuthenticatedUser) {
    const subtask = await taskRepository.findSubtaskById(subtaskId, organizationId);
    if (!subtask) throw new NotFoundError('Subtask');

    const task = await taskRepository.findById(subtask.taskId.toString(), organizationId);
    if (!task) throw new NotFoundError('Task');
    await this.assertTaskAccess(task, actor, true);

    await taskRepository.softDeleteSubtask(subtaskId, organizationId);
  }

  // Comments
  async listComments(taskId: string, organizationId: string, actor: AuthenticatedUser) {
    const task = await taskRepository.findById(taskId, organizationId);
    if (!task) throw new NotFoundError('Task');
    await this.assertTaskAccess(task, actor);

    const comments = await taskRepository.findComments(taskId, organizationId);
    return comments.map((c) => ({
      id: c._id.toString(),
      body: c.body,
      author: this.formatUserRef(c.authorId),
      createdAt: c.createdAt,
    }));
  }

  async addComment(taskId: string, organizationId: string, body: string, actor: AuthenticatedUser) {
    if (!accessControlService.hasPermission(actor, Permissions.TASKS_COMMENT)) {
      throw new AuthorizationError();
    }

    const task = await taskRepository.findById(taskId, organizationId);
    if (!task) throw new NotFoundError('Task');
    await this.assertTaskAccess(task, actor);

    const comment = await taskRepository.createComment({
      organizationId: organizationId as unknown as Types.ObjectId,
      taskId: task._id,
      authorId: actor.id as unknown as Types.ObjectId,
      body,
    });

    await this.recordHistory(organizationId, taskId, actor.id, TaskHistoryAction.COMMENT_ADDED, 'comment', null, comment._id.toString());

    return { id: comment._id.toString(), body: comment.body, createdAt: comment.createdAt };
  }

  async listHistory(taskId: string, organizationId: string, actor: AuthenticatedUser, page: number, limit: number) {
    const task = await taskRepository.findById(taskId, organizationId);
    if (!task) throw new NotFoundError('Task');
    await this.assertTaskAccess(task, actor);

    const { items, total } = await taskHistoryRepository.findByTask(taskId, organizationId, { page, limit });
    return {
      history: items.map((h) => ({
        id: h._id.toString(),
        actorId: h.actorId.toString(),
        action: h.action,
        field: h.field,
        oldValue: h.oldValue,
        newValue: h.newValue,
        metadata: h.metadata,
        createdAt: h.createdAt,
      })),
      meta: buildPaginationMeta(total, page, limit),
    };
  }

  async listTimeLogs(taskId: string, organizationId: string, actor: AuthenticatedUser, page: number, limit: number) {
    const task = await taskRepository.findById(taskId, organizationId);
    if (!task) throw new NotFoundError('Task');
    await this.assertTaskAccess(task, actor);

    const { items, total } = await taskTimeLogRepository.findByTask(taskId, organizationId, { page, limit });
    const totalHours = await taskTimeLogRepository.sumHoursByTask(taskId, organizationId);

    return {
      timeLogs: items.map((l) => ({
        id: l._id.toString(),
        userId: l.userId.toString(),
        hours: l.hours,
        description: l.description,
        loggedAt: l.loggedAt,
        createdAt: l.createdAt,
      })),
      totalHours,
      meta: buildPaginationMeta(total, page, limit),
    };
  }

  async createTimeLog(
    taskId: string,
    organizationId: string,
    input: { hours: number; description?: string; loggedAt?: string },
    actor: AuthenticatedUser,
  ) {
    if (!accessControlService.hasPermission(actor, Permissions.TASKS_TIME_LOG)) {
      throw new AuthorizationError();
    }

    const task = await taskRepository.findById(taskId, organizationId);
    if (!task) throw new NotFoundError('Task');
    await this.assertTaskAccess(task, actor);

    const log = await taskTimeLogRepository.create({
      organizationId,
      taskId,
      userId: actor.id,
      hours: input.hours,
      description: input.description,
      loggedAt: input.loggedAt ? new Date(input.loggedAt) : undefined,
    });

    const totalHours = await taskTimeLogRepository.sumHoursByTask(taskId, organizationId);
    await taskRepository.updateById(taskId, organizationId, { loggedHours: totalHours });

    await this.recordHistory(organizationId, taskId, actor.id, TaskHistoryAction.TIME_LOGGED, 'hours', null, input.hours);

    return {
      id: log._id.toString(),
      userId: log.userId.toString(),
      hours: log.hours,
      description: log.description,
      loggedAt: log.loggedAt,
      createdAt: log.createdAt,
    };
  }
}

export const taskService = new TaskService();
