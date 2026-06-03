import { auditLogRepository } from '@modules/audit/infrastructure/repositories/auditLog.repository';
import { IAuditLog } from '@modules/audit/infrastructure/models/auditLog.model';
import { accessControlService } from '@modules/rbac/application/services/accessControl.service';
import { AuthenticatedUser } from '@shared/types/common.types';
import { AuthorizationError, NotFoundError } from '@shared/errors/AppError';
import { Permissions } from '@shared/constants/permissions';
import { buildPaginationMeta } from '@shared/utils/pagination';

export class AuditReadService {
  private format(log: IAuditLog) {
    return {
      id: log._id.toString(),
      actorId: log.actorId?.toString() ?? null,
      actorEmail: log.actorEmail,
      action: log.action,
      resource: log.resource,
      resourceId: log.resourceId?.toString() ?? null,
      changes: log.changes,
      ipAddress: log.ipAddress,
      userAgent: log.userAgent,
      requestId: log.requestId,
      metadata: log.metadata,
      createdAt: log.createdAt,
    };
  }

  private assertRead(actor: AuthenticatedUser) {
    if (!accessControlService.hasPermission(actor, Permissions.AUDIT_READ)) {
      throw new AuthorizationError();
    }
  }

  async list(
    organizationId: string,
    actor: AuthenticatedUser,
    page: number,
    limit: number,
    filters: {
      actorId?: string;
      resource?: string;
      action?: string;
      from?: string;
      to?: string;
    },
  ) {
    this.assertRead(actor);

    const { items, total } = await auditLogRepository.findByOrganization({
      organizationId,
      page,
      limit,
      actorId: filters.actorId,
      resource: filters.resource,
      action: filters.action,
      from: filters.from ? new Date(filters.from) : undefined,
      to: filters.to ? new Date(filters.to) : undefined,
    });

    return { logs: items.map((l) => this.format(l)), meta: buildPaginationMeta(total, page, limit) };
  }

  async getById(id: string, organizationId: string, actor: AuthenticatedUser) {
    this.assertRead(actor);

    const log = await auditLogRepository.findById(id, organizationId);
    if (!log) throw new NotFoundError('Audit log');
    return this.format(log);
  }

  async listByResource(
    organizationId: string,
    resource: string,
    resourceId: string,
    actor: AuthenticatedUser,
    page: number,
    limit: number,
  ) {
    this.assertRead(actor);

    const { items, total } = await auditLogRepository.findByResource(organizationId, resource, resourceId, page, limit);
    return { logs: items.map((l) => this.format(l)), meta: buildPaginationMeta(total, page, limit) };
  }
}

export const auditReadService = new AuditReadService();
