import { IAuditLog, AuditLogModel } from '@modules/audit/infrastructure/models/auditLog.model';
import { AuditAction } from '@shared/constants/enums';
import { Types } from 'mongoose';

export interface CreateAuditLogInput {
  organizationId: string;
  actorId?: string | null;
  actorEmail?: string;
  action: AuditAction | string;
  resource: string;
  resourceId?: string | null;
  changes?: { before: Record<string, unknown> | null; after: Record<string, unknown> | null };
  ipAddress?: string;
  userAgent?: string;
  requestId?: string;
  metadata?: Record<string, unknown>;
}

export interface AuditLogListQuery {
  organizationId: string;
  page: number;
  limit: number;
  actorId?: string;
  resource?: string;
  action?: string;
  resourceId?: string;
  from?: Date;
  to?: Date;
}

export class AuditLogRepository {
  async create(data: CreateAuditLogInput): Promise<IAuditLog> {
    return AuditLogModel.create({
      organizationId: new Types.ObjectId(data.organizationId),
      actorId: data.actorId ? new Types.ObjectId(data.actorId) : null,
      actorEmail: data.actorEmail ?? 'system',
      action: data.action,
      resource: data.resource,
      resourceId: data.resourceId ? new Types.ObjectId(data.resourceId) : null,
      changes: data.changes ?? { before: null, after: null },
      ipAddress: data.ipAddress ?? '',
      userAgent: data.userAgent ?? '',
      requestId: data.requestId ?? '',
      metadata: data.metadata ?? {},
    });
  }

  async findById(id: string, organizationId: string): Promise<IAuditLog | null> {
    return AuditLogModel.findOne({ _id: id, organizationId }).exec();
  }

  async findByOrganization(query: AuditLogListQuery): Promise<{ items: IAuditLog[]; total: number }> {
    const filter: Record<string, unknown> = { organizationId: new Types.ObjectId(query.organizationId) };
    if (query.actorId) filter.actorId = new Types.ObjectId(query.actorId);
    if (query.resource) filter.resource = query.resource;
    if (query.action) filter.action = query.action;
    if (query.resourceId) filter.resourceId = new Types.ObjectId(query.resourceId);
    if (query.from || query.to) {
      filter.createdAt = {
        ...(query.from ? { $gte: query.from } : {}),
        ...(query.to ? { $lte: query.to } : {}),
      };
    }

    const skip = (query.page - 1) * query.limit;
    const [items, total] = await Promise.all([
      AuditLogModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(query.limit).exec(),
      AuditLogModel.countDocuments(filter),
    ]);
    return { items, total };
  }

  async findByResource(
    organizationId: string,
    resource: string,
    resourceId: string,
    page: number,
    limit: number,
  ): Promise<{ items: IAuditLog[]; total: number }> {
    return this.findByOrganization({ organizationId, page, limit, resource, resourceId });
  }
}

export const auditLogRepository = new AuditLogRepository();
