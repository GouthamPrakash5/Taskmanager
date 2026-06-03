import { Types } from 'mongoose';
import { projectRepository } from '@modules/projects/infrastructure/repositories/project.repository';
import { taskRepository } from '@modules/tasks/infrastructure/repositories/task.repository';
import { userRepository } from '@modules/users/infrastructure/repositories/user.repository';
import { IProject } from '@modules/projects/infrastructure/models/project.model';
import { TaskModel } from '@modules/tasks/infrastructure/models/task.model';
import { TicketModel } from '@modules/tickets/infrastructure/models/ticket.model';
import { auditService } from '@modules/audit/application/services/audit.service';
import { accessControlService } from '@modules/rbac/application/services/accessControl.service';
import { AuthenticatedUser } from '@shared/types/common.types';
import { AuthorizationError, ConflictError, NotFoundError, ValidationError } from '@shared/errors/AppError';
import { AuditAction, ProjectStatus, TaskStatus, TicketStatus, UserRole } from '@shared/constants/enums';
import { Permissions } from '@shared/constants/permissions';
import { buildPaginationMeta } from '@shared/utils/pagination';
import { generateSlug } from '@shared/utils/slugify';

export interface CreateProjectInput {
  name: string;
  description?: string;
  clientId?: string;
  teamLeadId: string;
  startDate?: string;
  endDate?: string;
  status?: ProjectStatus;
  memberIds?: string[];
  tags?: string[];
}

export interface UpdateProjectInput {
  name?: string;
  description?: string;
  clientId?: string | null;
  teamLeadId?: string;
  startDate?: string | null;
  endDate?: string | null;
  status?: ProjectStatus;
  tags?: string[];
}

export class ProjectService {
  private formatUserRef(u: unknown) {
    if (!u || typeof u !== 'object' || !('_id' in (u as object))) return null;
    const user = u as { _id: { toString(): string }; firstName: string; lastName: string; email: string; roleSlug?: string };
    return { id: user._id.toString(), firstName: user.firstName, lastName: user.lastName, email: user.email, roleSlug: user.roleSlug };
  }

  private formatProject(project: IProject) {
    return {
      id: project._id.toString(),
      name: project.name,
      description: project.description,
      clientId: project.clientId?.toString() ?? null,
      client: this.formatUserRef(project.clientId),
      teamLeadId: project.teamLeadId.toString(),
      teamLead: this.formatUserRef(project.teamLeadId),
      status: project.status,
      startDate: project.startDate,
      endDate: project.endDate,
      tags: project.tags,
      settings: project.settings,
      createdAt: project.createdAt,
      updatedAt: project.updatedAt,
    };
  }

  private canAccessProject(actor: AuthenticatedUser, project: IProject, isMember: boolean): boolean {
    if (accessControlService.hasPermission(actor, Permissions.PROJECTS_READ_ALL)) return true;
    if (!accessControlService.hasPermission(actor, Permissions.PROJECTS_READ_ASSIGNED)) return false;
    return (
      isMember ||
      project.teamLeadId.toString() === actor.id ||
      project.clientId?.toString() === actor.id
    );
  }

  async list(organizationId: string, actor: AuthenticatedUser, page: number, limit: number, filters: {
    search?: string;
    status?: ProjectStatus;
  }) {
    const canReadAll = accessControlService.hasPermission(actor, Permissions.PROJECTS_READ_ALL);

    const { projects, total } = await projectRepository.findByOrganization({
      organizationId,
      page,
      limit,
      ...filters,
      userId: canReadAll ? undefined : actor.id,
    });

    return { projects: projects.map((p) => this.formatProject(p)), meta: buildPaginationMeta(total, page, limit) };
  }

  async getById(id: string, organizationId: string, actor: AuthenticatedUser) {
    const project = await projectRepository.findById(id, organizationId);
    if (!project) throw new NotFoundError('Project');

    const isMember = await projectRepository.isMember(id, actor.id, organizationId);
    if (!this.canAccessProject(actor, project, isMember)) {
      throw new AuthorizationError();
    }

    const members = await projectRepository.findMembers(id, organizationId);
    return {
      ...this.formatProject(project),
      members: members.map((m) => ({
        id: m._id.toString(),
        userId: (m.userId as unknown as { _id: { toString(): string } })._id?.toString?.() ?? m.userId.toString(),
        user: this.formatUserRef(m.userId),
        role: m.role,
        joinedAt: m.joinedAt,
      })),
    };
  }

  async create(organizationId: string, input: CreateProjectInput, actor: AuthenticatedUser) {
    if (!accessControlService.hasPermission(actor, Permissions.PROJECTS_CREATE)) {
      throw new AuthorizationError();
    }

    const teamLead = await userRepository.findById(input.teamLeadId, organizationId);
    if (!teamLead) {
      throw new ValidationError('Invalid team lead', [{ field: 'teamLeadId', message: 'User not found' }]);
    }

    if (input.clientId) {
      const client = await userRepository.findById(input.clientId, organizationId);
      if (!client || client.roleSlug !== UserRole.CLIENT) {
        throw new ValidationError('Invalid client', [{ field: 'clientId', message: 'Client user not found' }]);
      }
    }

    const prefix = generateSlug(input.name).toUpperCase().slice(0, 4) || 'PROJ';

    const project = await projectRepository.create({
      organizationId: organizationId as unknown as IProject['organizationId'],
      name: input.name,
      description: input.description ?? '',
      clientId: input.clientId as unknown as IProject['clientId'],
      teamLeadId: input.teamLeadId as unknown as IProject['teamLeadId'],
      status: input.status ?? ProjectStatus.PLANNED,
      startDate: input.startDate ? new Date(input.startDate) : null,
      endDate: input.endDate ? new Date(input.endDate) : null,
      tags: input.tags ?? [],
      settings: { taskPrefix: prefix, ticketPrefix: 'TKT' },
      createdBy: actor.id as unknown as IProject['createdBy'],
    });

    await projectRepository.addMember({
      organizationId: organizationId as unknown as Types.ObjectId,
      projectId: project._id,
      userId: input.teamLeadId as unknown as Types.ObjectId,
      role: 'lead',
    });

    for (const memberId of input.memberIds ?? []) {
      if (memberId === input.teamLeadId) continue;
      const member = await userRepository.findById(memberId, organizationId);
      if (member) {
        await projectRepository.addMember({
          organizationId: organizationId as unknown as Types.ObjectId,
          projectId: project._id,
          userId: member._id,
          role: member.roleSlug === UserRole.CLIENT ? 'client' : 'member',
        });
      }
    }

    if (input.clientId && input.clientId !== input.teamLeadId) {
      await projectRepository.addMember({
        organizationId: organizationId as unknown as Types.ObjectId,
        projectId: project._id,
        userId: input.clientId as unknown as Types.ObjectId,
        role: 'client',
      });
    }

    await auditService.log({
      organizationId,
      actorId: actor.id,
      actorEmail: actor.email,
      action: AuditAction.CREATE,
      resource: 'projects',
      resourceId: project._id.toString(),
    });

    return this.formatProject(project);
  }

  async update(id: string, organizationId: string, input: UpdateProjectInput, actor: AuthenticatedUser) {
    const project = await projectRepository.findById(id, organizationId);
    if (!project) throw new NotFoundError('Project');

    const isLead = project.teamLeadId.toString() === actor.id;
    const canUpdateAll = accessControlService.hasPermission(actor, Permissions.PROJECTS_UPDATE);
    if (!canUpdateAll && !isLead) throw new AuthorizationError();

    if (input.clientId !== undefined && input.clientId !== null) {
      const client = await userRepository.findById(input.clientId, organizationId);
      if (!client || client.roleSlug !== UserRole.CLIENT) {
        throw new ValidationError('Invalid client', [{ field: 'clientId', message: 'Client user not found' }]);
      }
    }

    const updated = await projectRepository.updateById(id, organizationId, {
      ...input,
      ...(input.startDate !== undefined ? { startDate: input.startDate ? new Date(input.startDate) : null } : {}),
      ...(input.endDate !== undefined ? { endDate: input.endDate ? new Date(input.endDate) : null } : {}),
    });

    await auditService.log({
      organizationId,
      actorId: actor.id,
      actorEmail: actor.email,
      action: AuditAction.UPDATE,
      resource: 'projects',
      resourceId: id,
    });

    return this.formatProject(updated!);
  }

  async delete(id: string, organizationId: string, actor: AuthenticatedUser) {
    if (!accessControlService.hasPermission(actor, Permissions.PROJECTS_DELETE)) {
      throw new AuthorizationError();
    }

    const project = await projectRepository.findById(id, organizationId);
    if (!project) throw new NotFoundError('Project');

    await projectRepository.softDelete(id, organizationId);

    await auditService.log({
      organizationId,
      actorId: actor.id,
      actorEmail: actor.email,
      action: AuditAction.DELETE,
      resource: 'projects',
      resourceId: id,
    });
  }

  async addMember(projectId: string, organizationId: string, userId: string, role: 'member' | 'viewer' | 'client', actor: AuthenticatedUser) {
    if (!accessControlService.hasPermission(actor, Permissions.PROJECTS_ASSIGN_MEMBERS)) {
      throw new AuthorizationError();
    }

    const project = await projectRepository.findById(projectId, organizationId);
    if (!project) throw new NotFoundError('Project');

    const user = await userRepository.findById(userId, organizationId);
    if (!user) throw new NotFoundError('User');

    const existing = await projectRepository.findMember(projectId, userId, organizationId);
    if (existing) throw new ConflictError('User is already a project member');

    await projectRepository.addMember({
      organizationId: organizationId as unknown as Types.ObjectId,
      projectId: project._id,
      userId: user._id,
      role,
    });

    return this.getById(projectId, organizationId, actor);
  }

  async removeMember(projectId: string, organizationId: string, userId: string, actor: AuthenticatedUser) {
    if (!accessControlService.hasPermission(actor, Permissions.PROJECTS_ASSIGN_MEMBERS)) {
      throw new AuthorizationError();
    }

    const project = await projectRepository.findById(projectId, organizationId);
    if (!project) throw new NotFoundError('Project');

    if (project.teamLeadId.toString() === userId) {
      throw new ConflictError('Cannot remove project team lead');
    }

    await projectRepository.removeMember(projectId, userId, organizationId);
    return this.getById(projectId, organizationId, actor);
  }

  async listMembers(projectId: string, organizationId: string, actor: AuthenticatedUser) {
    await this.getById(projectId, organizationId, actor);
    const members = await projectRepository.findMembers(projectId, organizationId);
    return members.map((m) => ({
      id: m._id.toString(),
      userId: (m.userId as unknown as { _id: { toString(): string } })._id?.toString?.() ?? m.userId.toString(),
      user: this.formatUserRef(m.userId),
      role: m.role,
      joinedAt: m.joinedAt,
    }));
  }

  async updateMemberRole(
    projectId: string,
    organizationId: string,
    userId: string,
    role: 'lead' | 'member' | 'viewer' | 'client',
    actor: AuthenticatedUser,
  ) {
    if (!accessControlService.hasPermission(actor, Permissions.PROJECTS_ASSIGN_MEMBERS)) {
      throw new AuthorizationError();
    }

    const project = await projectRepository.findById(projectId, organizationId);
    if (!project) throw new NotFoundError('Project');

    const member = await projectRepository.findMember(projectId, userId, organizationId);
    if (!member) throw new NotFoundError('Project member');

    const updated = await projectRepository.updateMemberRole(projectId, userId, organizationId, role);
    return {
      id: updated!._id.toString(),
      userId,
      user: this.formatUserRef(updated!.userId),
      role: updated!.role,
      joinedAt: updated!.joinedAt,
    };
  }

  async getBacklog(projectId: string, organizationId: string, actor: AuthenticatedUser, page: number, limit: number) {
    await this.getById(projectId, organizationId, actor);

    const { tasks, total } = await taskRepository.findBacklog(projectId, organizationId, page, limit);
    return {
      tasks: tasks.map((t) => ({
        id: t._id.toString(),
        taskId: t.taskId,
        title: t.title,
        status: t.status,
        priority: t.priority,
        assigneeId: t.assigneeId?.toString() ?? null,
        position: t.position,
        storyPoints: t.storyPoints,
      })),
      meta: buildPaginationMeta(total, page, limit),
    };
  }

  async getDashboard(id: string, organizationId: string, actor: AuthenticatedUser) {
    const project = await this.getById(id, organizationId, actor);
    const projectOid = new Types.ObjectId(id);
    const orgOid = new Types.ObjectId(organizationId);

    const [totalTasks, completedTasks, openTickets] = await Promise.all([
      TaskModel.countDocuments({ organizationId: orgOid, projectId: projectOid }),
      TaskModel.countDocuments({ organizationId: orgOid, projectId: projectOid, status: TaskStatus.DONE }),
      TicketModel.countDocuments({
        organizationId: orgOid,
        projectId: projectOid,
        status: { $nin: [TicketStatus.CLOSED, TicketStatus.RESOLVED] },
      }),
    ]);

    const progress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

    return {
      project,
      metrics: {
        totalTasks,
        completedTasks,
        openTickets,
        progress,
      },
    };
  }
}

export const projectService = new ProjectService();
