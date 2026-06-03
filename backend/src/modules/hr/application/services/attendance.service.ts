import { Types } from 'mongoose';
import { attendanceRepository } from '@modules/hr/infrastructure/repositories/attendance.repository';
import { IAttendance } from '@modules/hr/infrastructure/models/attendance.model';
import { accessControlService } from '@modules/rbac/application/services/accessControl.service';
import { AuthenticatedUser } from '@shared/types/common.types';
import { AuthorizationError, ConflictError, NotFoundError } from '@shared/errors/AppError';
import { AttendanceStatus } from '@shared/constants/enums';
import { Permissions } from '@shared/constants/permissions';
import { buildPaginationMeta } from '@shared/utils/pagination';
import { startOfDay, calcWorkHours } from '@shared/utils/dateUtils';

export interface CheckInInput {
  lat?: number;
  lng?: number;
  notes?: string;
}

export interface UpdateAttendanceInput {
  status?: AttendanceStatus;
  checkIn?: string;
  checkOut?: string;
  notes?: string;
}

export class AttendanceService {
  private format(record: IAttendance) {
    return {
      id: record._id.toString(),
      userId: record.userId.toString(),
      date: record.date,
      checkIn: record.checkIn,
      checkOut: record.checkOut,
      status: record.status,
      workHours: record.workHours,
      notes: record.notes,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    };
  }

  async checkIn(organizationId: string, actor: AuthenticatedUser, input: CheckInInput = {}) {
    if (!accessControlService.hasPermission(actor, Permissions.ATTENDANCE_CHECKIN)) {
      throw new AuthorizationError();
    }

    const today = startOfDay();
    const existing = await attendanceRepository.findToday(actor.id, organizationId);

    if (existing?.checkIn && !existing.checkOut) {
      throw new ConflictError('Already checked in today');
    }

    if (existing?.checkOut) {
      throw new ConflictError('Already completed attendance for today');
    }

    const record = existing
      ? (await attendanceRepository.updateById(existing._id.toString(), organizationId, {
          checkIn: new Date(),
          status: AttendanceStatus.PRESENT,
          ...(input.lat !== undefined && input.lng !== undefined ? { location: { lat: input.lat, lng: input.lng } } : {}),
          notes: input.notes ?? existing.notes,
        }))!
      : await attendanceRepository.create({
          organizationId: organizationId as unknown as Types.ObjectId,
          userId: actor.id as unknown as Types.ObjectId,
          date: today,
          checkIn: new Date(),
          status: AttendanceStatus.PRESENT,
          location: input.lat !== undefined && input.lng !== undefined ? { lat: input.lat, lng: input.lng } : null,
          notes: input.notes ?? '',
        });

    return this.format(record);
  }

  async checkOut(organizationId: string, actor: AuthenticatedUser) {
    if (!accessControlService.hasPermission(actor, Permissions.ATTENDANCE_CHECKIN)) {
      throw new AuthorizationError();
    }

    const existing = await attendanceRepository.findToday(actor.id, organizationId);
    if (!existing?.checkIn) throw new ConflictError('Must check in first');
    if (existing.checkOut) throw new ConflictError('Already checked out');

    const checkOut = new Date();
    const workHours = calcWorkHours(existing.checkIn, checkOut);

    const updated = await attendanceRepository.updateById(existing._id.toString(), organizationId, {
      checkOut,
      workHours,
    });

    return this.format(updated!);
  }

  async getToday(organizationId: string, actor: AuthenticatedUser) {
    if (!accessControlService.hasPermission(actor, Permissions.ATTENDANCE_READ_OWN)) {
      throw new AuthorizationError();
    }

    const record = await attendanceRepository.findToday(actor.id, organizationId);
    return record ? this.format(record) : null;
  }

  async getMyHistory(organizationId: string, actor: AuthenticatedUser, page: number, limit: number) {
    if (!accessControlService.hasPermission(actor, Permissions.ATTENDANCE_READ_OWN)) {
      throw new AuthorizationError();
    }

    const { items, total } = await attendanceRepository.findByUser(actor.id, organizationId, page, limit);
    return { records: items.map((r) => this.format(r)), meta: buildPaginationMeta(total, page, limit) };
  }

  async listAll(organizationId: string, actor: AuthenticatedUser, page: number, limit: number, userId?: string) {
    if (!accessControlService.hasPermission(actor, Permissions.ATTENDANCE_READ_ALL)) {
      throw new AuthorizationError();
    }

    const { items, total } = await attendanceRepository.findByOrganization({ organizationId, page, limit, userId });
    return { records: items.map((r) => this.format(r)), meta: buildPaginationMeta(total, page, limit) };
  }

  async getReport(organizationId: string, actor: AuthenticatedUser, dateFrom: string, dateTo: string) {
    if (!accessControlService.hasPermission(actor, Permissions.ATTENDANCE_REPORT)) {
      throw new AuthorizationError();
    }

    const report = await attendanceRepository.getReport(organizationId, new Date(dateFrom), new Date(dateTo));
    return { dateFrom, dateTo, ...report };
  }

  async update(id: string, organizationId: string, input: UpdateAttendanceInput, actor: AuthenticatedUser) {
    if (!accessControlService.hasPermission(actor, Permissions.ATTENDANCE_MANAGE)) {
      throw new AuthorizationError();
    }

    const record = await attendanceRepository.findById(id, organizationId);
    if (!record) throw new NotFoundError('Attendance record');

    const checkIn = input.checkIn ? new Date(input.checkIn) : record.checkIn;
    const checkOut = input.checkOut ? new Date(input.checkOut) : record.checkOut;
    const workHours = checkIn && checkOut ? calcWorkHours(checkIn, checkOut) : record.workHours;

    const updated = await attendanceRepository.updateById(id, organizationId, {
      ...input,
      ...(input.checkIn ? { checkIn } : {}),
      ...(input.checkOut ? { checkOut } : {}),
      workHours,
      approvedBy: actor.id,
    });

    return this.format(updated!);
  }
}

export const attendanceService = new AttendanceService();
