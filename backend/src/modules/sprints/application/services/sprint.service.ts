import { Types } from 'mongoose';
import { sprintRepository } from '@modules/sprints/infrastructure/repositories/sprint.repository';
import { projectRepository } from '@modules/projects/infrastructure/repositories/project.repository';
import { ISprint } from '@modules/sprints/infrastructure/models/sprint.model';
import { auditService } from '@modules/audit/application/services/audit.service';
import { accessControlService } from '@modules/rbac/application/services/accessControl.service';
import { AuthenticatedUser } from '@shared/types/common.types';
import { AuthorizationError, ConflictError, NotFoundError, ValidationError } from '@shared/errors/AppError';
import { AuditAction, SprintStatus, TaskStatus } from '@shared/constants/enums';
import { Permissions } from '@shared/constants/permissions';

export interface CreateSprintInput {
  name: string;
  goal?: string;
  startDate: string;
  endDate: string;
}

export interface UpdateSprintInput {
  name?: string;
  goal?: string;
  startDate?: string;
  endDate?: string;
}

export class SprintService {
  private extractProjectId(projectId: ISprint['projectId'] | string): string {
    if (typeof projectId === 'string') return projectId;
    if (projectId && typeof projectId === 'object' && '_id' in projectId) {
      return (projectId as { _id: { toString(): string } })._id.toString();
    }
    return String(projectId);
  }

  private formatSprint(sprint: ISprint) {
    const project = sprint.projectId as unknown as { _id?: { toString(): string }; name?: string };
    const projectId = this.extractProjectId(sprint.projectId);
    return {
      id: sprint._id.toString(),
      projectId,
      projectName: project && typeof project === 'object' && 'name' in project ? project.name : undefined,
      name: sprint.name,
      goal: sprint.goal,
      startDate: sprint.startDate,
      endDate: sprint.endDate,
      status: sprint.status,
      completedAt: sprint.completedAt,
      metrics: sprint.metrics,
      createdAt: sprint.createdAt,
      updatedAt: sprint.updatedAt,
    };
  }

  private async assertProjectAccess(projectId: string, organizationId: string, actor: AuthenticatedUser) {
    const project = await projectRepository.findById(projectId, organizationId);
    if (!project) throw new NotFoundError('Project');

    const isMember = await projectRepository.isMember(projectId, actor.id, organizationId);
    const canRead =
      accessControlService.hasPermission(actor, Permissions.PROJECTS_READ_ALL) ||
      (accessControlService.hasPermission(actor, Permissions.PROJECTS_READ_ASSIGNED) &&
        (isMember || project.teamLeadId.toString() === actor.id || project.clientId?.toString() === actor.id));

    if (!canRead) throw new AuthorizationError();
    return project;
  }

  private assertSprintPermission(actor: AuthenticatedUser, permission: string) {
    if (!accessControlService.hasPermission(actor, permission)) {
      throw new AuthorizationError();
    }
  }

  async listByProject(projectId: string, organizationId: string, actor: AuthenticatedUser) {
    this.assertSprintPermission(actor, Permissions.SPRINTS_READ);
    await this.assertProjectAccess(projectId, organizationId, actor);

    const sprints = await sprintRepository.findByProject(projectId, organizationId);
    return sprints.map((s) => this.formatSprint(s));
  }

  async getById(id: string, organizationId: string, actor: AuthenticatedUser) {
    this.assertSprintPermission(actor, Permissions.SPRINTS_READ);

    const sprint = await sprintRepository.findById(id, organizationId);
    if (!sprint) throw new NotFoundError('Sprint');

    await this.assertProjectAccess(this.extractProjectId(sprint.projectId), organizationId, actor);
    return this.formatSprint(sprint);
  }

  async create(projectId: string, organizationId: string, input: CreateSprintInput, actor: AuthenticatedUser) {
    this.assertSprintPermission(actor, Permissions.SPRINTS_CREATE);
    await this.assertProjectAccess(projectId, organizationId, actor);

    const start = new Date(input.startDate);
    const end = new Date(input.endDate);
    if (end <= start) {
      throw new ValidationError('Invalid dates', [{ field: 'endDate', message: 'End date must be after start date' }]);
    }

    const sprint = await sprintRepository.create({
      organizationId: organizationId as unknown as Types.ObjectId,
      projectId: projectId as unknown as Types.ObjectId,
      name: input.name,
      goal: input.goal ?? '',
      startDate: start,
      endDate: end,
      status: SprintStatus.PLANNED,
    });

    await auditService.log({
      organizationId,
      actorId: actor.id,
      actorEmail: actor.email,
      action: AuditAction.CREATE,
      resource: 'sprints',
      resourceId: sprint._id.toString(),
    });

    return this.formatSprint(sprint);
  }

  async update(id: string, organizationId: string, input: UpdateSprintInput, actor: AuthenticatedUser) {
    this.assertSprintPermission(actor, Permissions.SPRINTS_UPDATE);

    const sprint = await sprintRepository.findById(id, organizationId);
    if (!sprint) throw new NotFoundError('Sprint');
    if (sprint.status === SprintStatus.COMPLETED) {
      throw new ConflictError('Cannot update a completed sprint');
    }

    await this.assertProjectAccess(this.extractProjectId(sprint.projectId), organizationId, actor);

    const updated = await sprintRepository.updateById(id, organizationId, {
      ...input,
      ...(input.startDate ? { startDate: new Date(input.startDate) } : {}),
      ...(input.endDate ? { endDate: new Date(input.endDate) } : {}),
    });

    await auditService.log({
      organizationId,
      actorId: actor.id,
      actorEmail: actor.email,
      action: AuditAction.UPDATE,
      resource: 'sprints',
      resourceId: id,
    });

    return this.formatSprint(updated!);
  }

  async activate(id: string, organizationId: string, actor: AuthenticatedUser) {
    this.assertSprintPermission(actor, Permissions.SPRINTS_CLOSE);

    const sprint = await sprintRepository.findById(id, organizationId);
    if (!sprint) throw new NotFoundError('Sprint');

    if (sprint.status === SprintStatus.ACTIVE) {
      return this.formatSprint(sprint);
    }

    if (sprint.status === SprintStatus.COMPLETED) {
      throw new ConflictError('Cannot activate a completed sprint');
    }

    await this.assertProjectAccess(this.extractProjectId(sprint.projectId), organizationId, actor);

    const active = await sprintRepository.findActiveByProject(this.extractProjectId(sprint.projectId), organizationId);
    if (active && active._id.toString() !== id) {
      throw new ConflictError('Another sprint is already active for this project');
    }

    await sprintRepository.deactivateActiveSprint(this.extractProjectId(sprint.projectId), organizationId, id);

    const updated = await sprintRepository.updateById(id, organizationId, { status: SprintStatus.ACTIVE });
    return this.formatSprint(updated!);
  }

  async close(id: string, organizationId: string, actor: AuthenticatedUser) {
    this.assertSprintPermission(actor, Permissions.SPRINTS_CLOSE);

    const sprint = await sprintRepository.findById(id, organizationId);
    if (!sprint) throw new NotFoundError('Sprint');

    if (sprint.status === SprintStatus.COMPLETED) {
      return this.formatSprint(sprint);
    }

    await this.assertProjectAccess(this.extractProjectId(sprint.projectId), organizationId, actor);

    const updated = await sprintRepository.updateById(id, organizationId, {
      status: SprintStatus.COMPLETED,
      completedAt: new Date(),
    });

    await auditService.log({
      organizationId,
      actorId: actor.id,
      actorEmail: actor.email,
      action: AuditAction.UPDATE,
      resource: 'sprints',
      resourceId: id,
      metadata: { action: 'close' },
    });

    return this.formatSprint(updated!);
  }

  async getBoard(id: string, organizationId: string, actor: AuthenticatedUser) {
    const sprint = await this.getById(id, organizationId, actor);

    // Lazy import to avoid circular dependency at module load
    const { taskRepository } = await import('@modules/tasks/infrastructure/repositories/task.repository');

    const tasks = await taskRepository.findBySprint(id, organizationId);
    const columns = Object.values(TaskStatus).map((status) => ({
      status,
      tasks: tasks
        .filter((t) => t.status === status)
        .sort((a, b) => a.position - b.position)
        .map((t) => ({
          id: t._id.toString(),
          taskId: t.taskId,
          title: t.title,
          priority: t.priority,
          assigneeId: t.assigneeId?.toString() ?? null,
          storyPoints: t.storyPoints,
          position: t.position,
        })),
    }));

    return { sprint, columns };
  }

  async getBurndown(id: string, organizationId: string, actor: AuthenticatedUser) {
    const sprint = await this.getById(id, organizationId, actor);
    const totalPoints = sprint.metrics.totalStoryPoints;
    const completedPoints = sprint.metrics.completedStoryPoints;
    const remaining = totalPoints - completedPoints;

    const days: { date: string; remaining: number }[] = [];
    const start = new Date(sprint.startDate);
    const end = new Date(sprint.endDate);
    const dayMs = 86400000;
    const totalDays = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / dayMs));

    for (let i = 0; i <= totalDays; i++) {
      const d = new Date(start.getTime() + i * dayMs);
      const ideal = Math.max(0, Math.round(totalPoints - (totalPoints * i) / totalDays));
      days.push({ date: d.toISOString().slice(0, 10), remaining: ideal });
    }

    return {
      sprintId: sprint.id,
      idealLine: days,
      actualLine: [{ date: new Date().toISOString().slice(0, 10), remaining }],
      totalPoints,
      completedPoints,
    };
  }

  async getMetrics(id: string, organizationId: string, actor: AuthenticatedUser) {
    const sprint = await this.getById(id, organizationId, actor);
    return { sprintId: sprint.id, metrics: sprint.metrics };
  }
}

export const sprintService = new SprintService();
