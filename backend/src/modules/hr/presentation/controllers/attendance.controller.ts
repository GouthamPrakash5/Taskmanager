import { Request, Response } from 'express';
import { attendanceService } from '../../application/services/attendance.service';
import { sendSuccess } from '@shared/utils/apiResponse';
import { parsePaginationQuery } from '@shared/utils/pagination';
import { CheckInInput, UpdateAttendanceInput } from '../../application/services/attendance.service';

export class AttendanceController {
  async checkIn(req: Request, res: Response): Promise<Response> {
    const record = await attendanceService.checkIn(req.user!.organizationId, req.user!, req.body as CheckInInput);
    return sendSuccess(res, record, { statusCode: 201 });
  }

  async checkOut(req: Request, res: Response): Promise<Response> {
    const record = await attendanceService.checkOut(req.user!.organizationId, req.user!);
    return sendSuccess(res, record);
  }

  async today(req: Request, res: Response): Promise<Response> {
    const record = await attendanceService.getToday(req.user!.organizationId, req.user!);
    return sendSuccess(res, record);
  }

  async myHistory(req: Request, res: Response): Promise<Response> {
    const { page, limit } = parsePaginationQuery(req.query as Record<string, unknown>);
    const result = await attendanceService.getMyHistory(req.user!.organizationId, req.user!, page, limit);
    return sendSuccess(res, result.records, { meta: result.meta });
  }

  async listAll(req: Request, res: Response): Promise<Response> {
    const { page, limit } = parsePaginationQuery(req.query as Record<string, unknown>);
    const result = await attendanceService.listAll(
      req.user!.organizationId,
      req.user!,
      page,
      limit,
      req.query.userId ? String(req.query.userId) : undefined,
    );
    return sendSuccess(res, result.records, { meta: result.meta });
  }

  async report(req: Request, res: Response): Promise<Response> {
    const dateFrom = String(req.query.dateFrom ?? new Date().toISOString().slice(0, 10));
    const dateTo = String(req.query.dateTo ?? new Date().toISOString().slice(0, 10));
    const report = await attendanceService.getReport(req.user!.organizationId, req.user!, dateFrom, dateTo);
    return sendSuccess(res, report);
  }

  async update(req: Request, res: Response): Promise<Response> {
    const record = await attendanceService.update(
      String(req.params.id),
      req.user!.organizationId,
      req.body as UpdateAttendanceInput,
      req.user!,
    );
    return sendSuccess(res, record);
  }
}

export const attendanceController = new AttendanceController();
