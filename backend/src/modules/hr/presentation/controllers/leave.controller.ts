import { Request, Response } from 'express';
import { leaveService } from '../../application/services/leave.service';
import { sendSuccess } from '@shared/utils/apiResponse';
import { parsePaginationQuery } from '@shared/utils/pagination';
import { CreateLeaveInput } from '../../application/services/leave.service';

export class LeaveController {
  async list(req: Request, res: Response): Promise<Response> {
    const { page, limit } = parsePaginationQuery(req.query as Record<string, unknown>);
    const result = await leaveService.list(req.user!.organizationId, req.user!, page, limit);
    return sendSuccess(res, result.leaves, { meta: result.meta });
  }

  async listMy(req: Request, res: Response): Promise<Response> {
    const { page, limit } = parsePaginationQuery(req.query as Record<string, unknown>);
    const result = await leaveService.listMy(req.user!.organizationId, req.user!, page, limit);
    return sendSuccess(res, result.leaves, { meta: result.meta });
  }

  async listPending(req: Request, res: Response): Promise<Response> {
    const { page, limit } = parsePaginationQuery(req.query as Record<string, unknown>);
    const result = await leaveService.listPending(req.user!.organizationId, req.user!, page, limit);
    return sendSuccess(res, result.leaves, { meta: result.meta });
  }

  async getById(req: Request, res: Response): Promise<Response> {
    const leave = await leaveService.getById(String(req.params.id), req.user!.organizationId, req.user!);
    return sendSuccess(res, leave);
  }

  async create(req: Request, res: Response): Promise<Response> {
    const leave = await leaveService.create(req.user!.organizationId, req.body as CreateLeaveInput, req.user!);
    return sendSuccess(res, leave, { statusCode: 201 });
  }

  async approve(req: Request, res: Response): Promise<Response> {
    const leave = await leaveService.approve(String(req.params.id), req.user!.organizationId, req.user!);
    return sendSuccess(res, leave);
  }

  async reject(req: Request, res: Response): Promise<Response> {
    const leave = await leaveService.reject(String(req.params.id), req.user!.organizationId, req.body.reason, req.user!);
    return sendSuccess(res, leave);
  }

  async cancel(req: Request, res: Response): Promise<Response> {
    const leave = await leaveService.cancel(String(req.params.id), req.user!.organizationId, req.user!);
    return sendSuccess(res, leave);
  }

  async balance(req: Request, res: Response): Promise<Response> {
    const balance = await leaveService.getBalance(req.user!.organizationId, req.user!);
    return sendSuccess(res, balance);
  }
}

export const leaveController = new LeaveController();
