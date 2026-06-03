import { Types } from 'mongoose';
import { leaveRepository } from '@modules/hr/infrastructure/repositories/leave.repository';
import { ILeave } from '@modules/hr/infrastructure/models/leave.model';
import { accessControlService } from '@modules/rbac/application/services/accessControl.service';
import { AuthenticatedUser } from '@shared/types/common.types';
import { AuthorizationError, ConflictError, NotFoundError, ValidationError } from '@shared/errors/AppError';
import { LeaveStatus, LeaveType } from '@shared/constants/enums';
import { Permissions } from '@shared/constants/permissions';
import { buildPaginationMeta } from '@shared/utils/pagination';
import { daysBetweenInclusive } from '@shared/utils/dateUtils';

const LEAVE_ENTITLEMENTS: Record<LeaveType, number> = {
  [LeaveType.ANNUAL]: 20,
  [LeaveType.SICK]: 10,
  [LeaveType.PERSONAL]: 5,
  [LeaveType.UNPAID]: 365,
};

export interface CreateLeaveInput {
  type: LeaveType;
  startDate: string;
  endDate: string;
  reason?: string;
}

export class LeaveService {
  private extractObjectId(ref: unknown): string {
    if (!ref) return '';
    if (typeof ref === 'object' && '_id' in (ref as object)) {
      return (ref as { _id: { toString(): string } })._id.toString();
    }
    return String(ref);
  }

  private formatUserRef(u: unknown) {
    if (!u || typeof u !== 'object' || !('_id' in (u as object))) return null;
    const user = u as { _id: { toString(): string }; firstName: string; lastName: string; email: string };
    return { id: user._id.toString(), firstName: user.firstName, lastName: user.lastName, email: user.email };
  }

  private format(leave: ILeave) {
    return {
      id: leave._id.toString(),
      userId: this.extractObjectId(leave.userId),
      user: this.formatUserRef(leave.userId),
      type: leave.type,
      startDate: leave.startDate,
      endDate: leave.endDate,
      days: leave.days,
      reason: leave.reason,
      status: leave.status,
      approverId: leave.approverId?.toString() ?? null,
      approver: this.formatUserRef(leave.approverId),
      approvedAt: leave.approvedAt,
      rejectionReason: leave.rejectionReason,
      createdAt: leave.createdAt,
      updatedAt: leave.updatedAt,
    };
  }

  async list(organizationId: string, actor: AuthenticatedUser, page: number, limit: number) {
    if (!accessControlService.hasPermission(actor, Permissions.LEAVES_READ_ALL)) {
      throw new AuthorizationError();
    }

    const { items, total } = await leaveRepository.findByOrganization({ organizationId, page, limit });
    return { leaves: items.map((l) => this.format(l)), meta: buildPaginationMeta(total, page, limit) };
  }

  async listMy(organizationId: string, actor: AuthenticatedUser, page: number, limit: number) {
    if (!accessControlService.hasPermission(actor, Permissions.LEAVES_READ_OWN)) {
      throw new AuthorizationError();
    }

    const { items, total } = await leaveRepository.findByOrganization({
      organizationId,
      page,
      limit,
      userId: actor.id,
    });

    return { leaves: items.map((l) => this.format(l)), meta: buildPaginationMeta(total, page, limit) };
  }

  async listPending(organizationId: string, actor: AuthenticatedUser, page: number, limit: number) {
    if (!accessControlService.hasPermission(actor, Permissions.LEAVES_APPROVE)) {
      throw new AuthorizationError();
    }

    const { items, total } = await leaveRepository.findByOrganization({
      organizationId,
      page,
      limit,
      status: LeaveStatus.PENDING,
    });

    return { leaves: items.map((l) => this.format(l)), meta: buildPaginationMeta(total, page, limit) };
  }

  async getById(id: string, organizationId: string, actor: AuthenticatedUser) {
    const leave = await leaveRepository.findById(id, organizationId);
    if (!leave) throw new NotFoundError('Leave request');

    const isOwner = this.extractObjectId(leave.userId) === actor.id;
    const canReadAll = accessControlService.hasPermission(actor, Permissions.LEAVES_READ_ALL);
    const canReadOwn = accessControlService.hasPermission(actor, Permissions.LEAVES_READ_OWN) && isOwner;

    if (!canReadAll && !canReadOwn) throw new AuthorizationError();
    return this.format(leave);
  }

  async create(organizationId: string, input: CreateLeaveInput, actor: AuthenticatedUser) {
    if (!accessControlService.hasPermission(actor, Permissions.LEAVES_CREATE)) {
      throw new AuthorizationError();
    }

    const start = new Date(input.startDate);
    const end = new Date(input.endDate);
    if (end < start) {
      throw new ValidationError('Invalid dates', [{ field: 'endDate', message: 'End date must be on or after start date' }]);
    }

    const days = daysBetweenInclusive(start, end);

    const leave = await leaveRepository.create({
      organizationId: organizationId as unknown as Types.ObjectId,
      userId: actor.id as unknown as Types.ObjectId,
      type: input.type,
      startDate: start,
      endDate: end,
      days,
      reason: input.reason ?? '',
      status: LeaveStatus.PENDING,
    });

    return this.format(leave);
  }

  async approve(id: string, organizationId: string, actor: AuthenticatedUser) {
    if (!accessControlService.hasPermission(actor, Permissions.LEAVES_APPROVE)) {
      throw new AuthorizationError();
    }

    const leave = await leaveRepository.findById(id, organizationId);
    if (!leave) throw new NotFoundError('Leave request');
    if (leave.status !== LeaveStatus.PENDING) throw new ConflictError('Leave is not pending');

    const updated = await leaveRepository.updateById(id, organizationId, {
      status: LeaveStatus.APPROVED,
      approverId: actor.id,
      approvedAt: new Date(),
    });

    return this.format(updated!);
  }

  async reject(id: string, organizationId: string, reason: string, actor: AuthenticatedUser) {
    if (!accessControlService.hasPermission(actor, Permissions.LEAVES_APPROVE)) {
      throw new AuthorizationError();
    }

    const leave = await leaveRepository.findById(id, organizationId);
    if (!leave) throw new NotFoundError('Leave request');
    if (leave.status !== LeaveStatus.PENDING) throw new ConflictError('Leave is not pending');

    const updated = await leaveRepository.updateById(id, organizationId, {
      status: LeaveStatus.REJECTED,
      approverId: actor.id,
      approvedAt: new Date(),
      rejectionReason: reason,
    });

    return this.format(updated!);
  }

  async cancel(id: string, organizationId: string, actor: AuthenticatedUser) {
    const leave = await leaveRepository.findById(id, organizationId);
    if (!leave) throw new NotFoundError('Leave request');

    if (leave.userId.toString() !== actor.id) throw new AuthorizationError();
    if (leave.status !== LeaveStatus.PENDING) throw new ConflictError('Only pending leaves can be cancelled');

    const updated = await leaveRepository.updateById(id, organizationId, { status: LeaveStatus.CANCELLED });
    return this.format(updated!);
  }

  async getBalance(organizationId: string, actor: AuthenticatedUser) {
    if (!accessControlService.hasPermission(actor, Permissions.LEAVES_READ_OWN)) {
      throw new AuthorizationError();
    }

    const year = new Date().getFullYear();
    const balance = await Promise.all(
      Object.values(LeaveType).map(async (type) => {
        const entitlement = LEAVE_ENTITLEMENTS[type];
        const used = await leaveRepository.sumApprovedDays(actor.id, organizationId, type, year);
        return { type, entitlement, used, remaining: Math.max(0, entitlement - used) };
      }),
    );

    return { year, balance };
  }
}

export const leaveService = new LeaveService();
