import { UpdateQuery } from 'mongoose';
import { AttendanceModel, IAttendance } from '../models/attendance.model';
import { AttendanceStatus } from '@shared/constants/enums';
import { startOfDay, endOfDay } from '@shared/utils/dateUtils';

export interface AttendanceListQuery {
  organizationId: string;
  page: number;
  limit: number;
  userId?: string;
  dateFrom?: Date;
  dateTo?: Date;
  status?: AttendanceStatus;
}

export class AttendanceRepository {
  async findToday(userId: string, organizationId: string): Promise<IAttendance | null> {
    const today = startOfDay();
    return AttendanceModel.findOne({ userId, organizationId, date: today }).exec();
  }

  async findById(id: string, organizationId: string): Promise<IAttendance | null> {
    return AttendanceModel.findOne({ _id: id, organizationId }).populate('userId', 'firstName lastName email').exec();
  }

  async create(data: Partial<IAttendance>): Promise<IAttendance> {
    return AttendanceModel.create(data);
  }

  async updateById(id: string, organizationId: string, data: UpdateQuery<IAttendance>): Promise<IAttendance | null> {
    return AttendanceModel.findOneAndUpdate({ _id: id, organizationId }, data, { new: true }).exec();
  }

  async findByUser(userId: string, organizationId: string, page: number, limit: number): Promise<{ items: IAttendance[]; total: number }> {
    const filter = { userId, organizationId };
    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      AttendanceModel.find(filter).sort({ date: -1 }).skip(skip).limit(limit).exec(),
      AttendanceModel.countDocuments(filter),
    ]);
    return { items, total };
  }

  async findByOrganization(query: AttendanceListQuery): Promise<{ items: IAttendance[]; total: number }> {
    const filter: Record<string, unknown> = { organizationId: query.organizationId };
    if (query.userId) filter.userId = query.userId;
    if (query.status) filter.status = query.status;
    if (query.dateFrom || query.dateTo) {
      filter.date = {};
      if (query.dateFrom) (filter.date as Record<string, Date>).$gte = query.dateFrom;
      if (query.dateTo) (filter.date as Record<string, Date>).$lte = query.dateTo;
    }

    const skip = (query.page - 1) * query.limit;
    const [items, total] = await Promise.all([
      AttendanceModel.find(filter)
        .populate('userId', 'firstName lastName email')
        .sort({ date: -1 })
        .skip(skip)
        .limit(query.limit)
        .exec(),
      AttendanceModel.countDocuments(filter),
    ]);
    return { items, total };
  }

  async getReport(organizationId: string, dateFrom: Date, dateTo: Date): Promise<{
    totalRecords: number;
    present: number;
    absent: number;
    wfh: number;
    halfDay: number;
  }> {
    const items = await AttendanceModel.find({
      organizationId,
      date: { $gte: dateFrom, $lte: dateTo },
    }).exec();

    return {
      totalRecords: items.length,
      present: items.filter((i) => i.status === AttendanceStatus.PRESENT).length,
      absent: items.filter((i) => i.status === AttendanceStatus.ABSENT).length,
      wfh: items.filter((i) => i.status === AttendanceStatus.WFH).length,
      halfDay: items.filter((i) => i.status === AttendanceStatus.HALF_DAY).length,
    };
  }
}

export const attendanceRepository = new AttendanceRepository();
