import { Types } from 'mongoose';
import { ticketRepository } from '@modules/tickets/infrastructure/repositories/ticket.repository';
import { projectRepository } from '@modules/projects/infrastructure/repositories/project.repository';
import { userRepository } from '@modules/users/infrastructure/repositories/user.repository';
import { ITicket } from '@modules/tickets/infrastructure/models/ticket.model';
import { auditService } from '@modules/audit/application/services/audit.service';
import { accessControlService } from '@modules/rbac/application/services/accessControl.service';
import { AuthenticatedUser } from '@shared/types/common.types';
import { AuthorizationError, ConflictError, NotFoundError, ValidationError } from '@shared/errors/AppError';
import { AuditAction, TaskPriority, TicketCategory, TicketStatus } from '@shared/constants/enums';
import { Permissions } from '@shared/constants/permissions';
import { buildPaginationMeta } from '@shared/utils/pagination';

export interface CreateTicketInput {
  title: string;
  description?: string;
  category?: TicketCategory;
  priority?: TaskPriority;
  projectId: string;
  tags?: string[];
}

export interface UpdateTicketInput {
  title?: string;
  description?: string;
  category?: TicketCategory;
  priority?: TaskPriority;
  tags?: string[];
}

const SLA_HOURS: Record<TaskPriority, { response: number; resolution: number }> = {
  [TaskPriority.LOW]: { response: 24, resolution: 72 },
  [TaskPriority.MEDIUM]: { response: 8, resolution: 48 },
  [TaskPriority.HIGH]: { response: 4, resolution: 24 },
  [TaskPriority.CRITICAL]: { response: 1, resolution: 8 },
};

export class TicketService {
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

  private formatTicket(ticket: ITicket) {
    return {
      id: ticket._id.toString(),
      ticketNumber: ticket.ticketNumber,
      title: ticket.title,
      description: ticket.description,
      category: ticket.category,
      priority: ticket.priority,
      projectId: this.extractObjectId(ticket.projectId),
      reporterId: this.extractObjectId(ticket.reporterId),
      reporter: this.formatUserRef(ticket.reporterId),
      assigneeId: ticket.assigneeId ? this.extractObjectId(ticket.assigneeId) : null,
      assignee: this.formatUserRef(ticket.assigneeId),
      status: ticket.status,
      sla: ticket.sla,
      satisfaction: ticket.satisfaction,
      tags: ticket.tags,
      createdAt: ticket.createdAt,
      updatedAt: ticket.updatedAt,
    };
  }

  private buildSla(priority: TaskPriority) {
    const now = new Date();
    const config = SLA_HOURS[priority];
    return {
      responseDueAt: new Date(now.getTime() + config.response * 3600000),
      resolutionDueAt: new Date(now.getTime() + config.resolution * 3600000),
      respondedAt: null,
      resolvedAt: null,
      breached: false,
    };
  }

  private async assertTicketAccess(ticket: ITicket, actor: AuthenticatedUser) {
    const organizationId = ticket.organizationId.toString();
    const projectId = this.extractObjectId(ticket.projectId);
    const isReporter = this.extractObjectId(ticket.reporterId) === actor.id;
    const isAssignee = ticket.assigneeId ? this.extractObjectId(ticket.assigneeId) === actor.id : false;
    const isMember = await projectRepository.isMember(projectId, actor.id, organizationId);

    if (accessControlService.hasPermission(actor, Permissions.TICKETS_READ_ALL)) return;
    if (accessControlService.hasPermission(actor, Permissions.TICKETS_READ_PROJECT) && isMember) return;
    if (accessControlService.hasPermission(actor, Permissions.TICKETS_READ_OWN) && isReporter) return;

    throw new AuthorizationError();
  }

  async list(organizationId: string, actor: AuthenticatedUser, page: number, limit: number, filters: {
    projectId?: string;
    status?: TicketStatus[];
    priority?: TaskPriority;
    search?: string;
  }) {
    if (!accessControlService.hasPermission(actor, Permissions.TICKETS_READ_ALL)) {
      throw new AuthorizationError();
    }

    const { tickets, total } = await ticketRepository.findByOrganization({ organizationId, page, limit, ...filters });
    return { tickets: tickets.map((t) => this.formatTicket(t)), meta: buildPaginationMeta(total, page, limit) };
  }

  async listMy(organizationId: string, actor: AuthenticatedUser, page: number, limit: number) {
    if (!accessControlService.hasPermission(actor, Permissions.TICKETS_READ_OWN)) {
      throw new AuthorizationError();
    }

    const { tickets, total } = await ticketRepository.findByOrganization({
      organizationId,
      page,
      limit,
      reporterId: actor.id,
    });

    return { tickets: tickets.map((t) => this.formatTicket(t)), meta: buildPaginationMeta(total, page, limit) };
  }

  async getById(id: string, organizationId: string, actor: AuthenticatedUser) {
    const ticket = await ticketRepository.findById(id, organizationId);
    if (!ticket) throw new NotFoundError('Ticket');
    await this.assertTicketAccess(ticket, actor);
    return this.formatTicket(ticket);
  }

  async create(organizationId: string, input: CreateTicketInput, actor: AuthenticatedUser) {
    if (!accessControlService.hasPermission(actor, Permissions.TICKETS_CREATE)) {
      throw new AuthorizationError();
    }

    const project = await projectRepository.findById(input.projectId, organizationId);
    if (!project) throw new NotFoundError('Project');

    const priority = input.priority ?? TaskPriority.MEDIUM;
    const ticketNumber = await ticketRepository.getNextTicketNumber(input.projectId, organizationId);

    const ticket = await ticketRepository.create({
      organizationId: organizationId as unknown as Types.ObjectId,
      ticketNumber,
      title: input.title,
      description: input.description ?? '',
      category: input.category ?? TicketCategory.SUPPORT,
      priority,
      projectId: input.projectId as unknown as Types.ObjectId,
      reporterId: actor.id as unknown as Types.ObjectId,
      status: TicketStatus.NEW,
      sla: this.buildSla(priority),
      satisfaction: { rating: null, feedback: '', ratedAt: null },
      tags: input.tags ?? [],
    });

    await auditService.log({
      organizationId,
      actorId: actor.id,
      actorEmail: actor.email,
      action: AuditAction.CREATE,
      resource: 'tickets',
      resourceId: ticket._id.toString(),
    });

    return this.formatTicket(ticket);
  }

  async update(id: string, organizationId: string, input: UpdateTicketInput, actor: AuthenticatedUser) {
    if (!accessControlService.hasPermission(actor, Permissions.TICKETS_UPDATE)) {
      throw new AuthorizationError();
    }

    const ticket = await ticketRepository.findById(id, organizationId);
    if (!ticket) throw new NotFoundError('Ticket');

    const updated = await ticketRepository.updateById(id, organizationId, input);
    return this.formatTicket(updated!);
  }

  async updateStatus(id: string, organizationId: string, status: TicketStatus, actor: AuthenticatedUser) {
    if (!accessControlService.hasPermission(actor, Permissions.TICKETS_UPDATE)) {
      throw new AuthorizationError();
    }

    const ticket = await ticketRepository.findById(id, organizationId);
    if (!ticket) throw new NotFoundError('Ticket');

    const slaUpdate: Record<string, unknown> = {};
    if (status === TicketStatus.IN_PROGRESS && !ticket.sla.respondedAt) {
      slaUpdate['sla.respondedAt'] = new Date();
    }
    if ([TicketStatus.RESOLVED, TicketStatus.CLOSED].includes(status) && !ticket.sla.resolvedAt) {
      slaUpdate['sla.resolvedAt'] = new Date();
    }

    const updated = await ticketRepository.updateById(id, organizationId, { status, ...slaUpdate });
    return this.formatTicket(updated!);
  }

  async assign(id: string, organizationId: string, assigneeId: string, actor: AuthenticatedUser) {
    if (!accessControlService.hasPermission(actor, Permissions.TICKETS_ASSIGN)) {
      throw new AuthorizationError();
    }

    const ticket = await ticketRepository.findById(id, organizationId);
    if (!ticket) throw new NotFoundError('Ticket');

    const assignee = await userRepository.findById(assigneeId, organizationId);
    if (!assignee) throw new NotFoundError('User');

    const updated = await ticketRepository.updateById(id, organizationId, {
      assigneeId: assignee._id,
      status: ticket.status === TicketStatus.NEW ? TicketStatus.OPEN : ticket.status,
    });

    return this.formatTicket(updated!);
  }

  async close(id: string, organizationId: string, actor: AuthenticatedUser) {
    if (!accessControlService.hasPermission(actor, Permissions.TICKETS_CLOSE)) {
      throw new AuthorizationError();
    }

    const updated = await ticketRepository.updateById(id, organizationId, {
      status: TicketStatus.CLOSED,
      'sla.resolvedAt': new Date(),
    });

    if (!updated) throw new NotFoundError('Ticket');
    return this.formatTicket(updated);
  }

  async reopen(id: string, organizationId: string, actor: AuthenticatedUser) {
    if (!accessControlService.hasPermission(actor, Permissions.TICKETS_UPDATE)) {
      throw new AuthorizationError();
    }

    const updated = await ticketRepository.updateById(id, organizationId, { status: TicketStatus.REOPENED });
    if (!updated) throw new NotFoundError('Ticket');
    return this.formatTicket(updated);
  }

  async listComments(id: string, organizationId: string, actor: AuthenticatedUser) {
    const ticket = await ticketRepository.findById(id, organizationId);
    if (!ticket) throw new NotFoundError('Ticket');
    await this.assertTicketAccess(ticket, actor);

    const includeInternal = accessControlService.hasPermission(actor, Permissions.TICKETS_INTERNAL_NOTES);
    const comments = await ticketRepository.findComments(id, organizationId, includeInternal);

    return comments.map((c) => ({
      id: c._id.toString(),
      content: c.content,
      isInternal: c.isInternal,
      author: this.formatUserRef(c.authorId),
      createdAt: c.createdAt,
    }));
  }

  async addComment(id: string, organizationId: string, content: string, actor: AuthenticatedUser, isInternal = false) {
    if (!accessControlService.hasPermission(actor, Permissions.TICKETS_CREATE)) {
      throw new AuthorizationError();
    }

    const ticket = await ticketRepository.findById(id, organizationId);
    if (!ticket) throw new NotFoundError('Ticket');

    const comment = await ticketRepository.createComment({
      organizationId: organizationId as unknown as Types.ObjectId,
      ticketId: ticket._id,
      authorId: actor.id as unknown as Types.ObjectId,
      content,
      isInternal,
    });

    return { id: comment._id.toString(), content: comment.content, isInternal: comment.isInternal, createdAt: comment.createdAt };
  }

  async addInternalNote(id: string, organizationId: string, content: string, actor: AuthenticatedUser) {
    if (!accessControlService.hasPermission(actor, Permissions.TICKETS_INTERNAL_NOTES)) {
      throw new AuthorizationError();
    }
    return this.addComment(id, organizationId, content, actor, true);
  }

  async rate(id: string, organizationId: string, rating: number, feedback: string, actor: AuthenticatedUser) {
    const ticket = await ticketRepository.findById(id, organizationId);
    if (!ticket) throw new NotFoundError('Ticket');

    if (this.extractObjectId(ticket.reporterId) !== actor.id) {
      throw new AuthorizationError();
    }

    if (rating < 1 || rating > 5) {
      throw new ValidationError('Invalid rating', [{ field: 'rating', message: 'Must be between 1 and 5' }]);
    }

    const updated = await ticketRepository.updateById(id, organizationId, {
      satisfaction: { rating, feedback, ratedAt: new Date() },
    });

    return this.formatTicket(updated!);
  }

  async getSla(id: string, organizationId: string, actor: AuthenticatedUser) {
    const ticket = await this.getById(id, organizationId, actor);
    const now = new Date();
    const sla = ticket.sla;

    return {
      ticketId: ticket.id,
      ticketNumber: ticket.ticketNumber,
      status: ticket.status,
      responseDueAt: sla.responseDueAt,
      resolutionDueAt: sla.resolutionDueAt,
      respondedAt: sla.respondedAt,
      resolvedAt: sla.resolvedAt,
      responseBreached: sla.responseDueAt ? !sla.respondedAt && now > new Date(sla.responseDueAt) : false,
      resolutionBreached: sla.resolutionDueAt ? !sla.resolvedAt && now > new Date(sla.resolutionDueAt) : false,
    };
  }

  async listFollowers(id: string, organizationId: string, actor: AuthenticatedUser) {
    const ticket = await ticketRepository.findById(id, organizationId);
    if (!ticket) throw new NotFoundError('Ticket');
    await this.assertTicketAccess(ticket, actor);

    const followers = await ticketRepository.findFollowers(id, organizationId);
    return followers.map((f) => ({
      id: f._id.toString(),
      user: this.formatUserRef(f.userId),
      createdAt: f.createdAt,
    }));
  }

  async follow(id: string, organizationId: string, actor: AuthenticatedUser) {
    const ticket = await ticketRepository.findById(id, organizationId);
    if (!ticket) throw new NotFoundError('Ticket');
    await this.assertTicketAccess(ticket, actor);

    const exists = await ticketRepository.isFollower(id, actor.id, organizationId);
    if (exists) throw new ConflictError('Already following this ticket');

    await ticketRepository.addFollower({
      organizationId: organizationId as unknown as Types.ObjectId,
      ticketId: ticket._id,
      userId: actor.id as unknown as Types.ObjectId,
    });

    return this.listFollowers(id, organizationId, actor);
  }

  async unfollow(id: string, organizationId: string, userId: string, actor: AuthenticatedUser) {
    const ticket = await ticketRepository.findById(id, organizationId);
    if (!ticket) throw new NotFoundError('Ticket');
    await this.assertTicketAccess(ticket, actor);

    await ticketRepository.removeFollower(id, userId, organizationId);
    return this.listFollowers(id, organizationId, actor);
  }
}

export const ticketService = new TicketService();
