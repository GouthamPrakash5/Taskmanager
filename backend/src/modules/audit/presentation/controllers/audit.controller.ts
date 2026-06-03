import { Request, Response } from 'express';
import { auditReadService } from '../../application/services/auditRead.service';
import { sendSuccess } from '@shared/utils/apiResponse';
import { parsePaginationQuery } from '@shared/utils/pagination';

export class AuditController {
  async list(req: Request, res: Response): Promise<Response> {
    const { page, limit } = parsePaginationQuery(req.query as Record<string, unknown>);
    const q = req.query;
    const result = await auditReadService.list(req.user!.organizationId, req.user!, page, limit, {
      actorId: q.actorId ? String(q.actorId) : undefined,
      resource: q.resource ? String(q.resource) : undefined,
      action: q.action ? String(q.action) : undefined,
      from: q.from ? String(q.from) : undefined,
      to: q.to ? String(q.to) : undefined,
    });
    return sendSuccess(res, result.logs, { meta: result.meta });
  }

  async getById(req: Request, res: Response): Promise<Response> {
    const log = await auditReadService.getById(String(req.params.id), req.user!.organizationId, req.user!);
    return sendSuccess(res, log);
  }

  async listByResource(req: Request, res: Response): Promise<Response> {
    const { page, limit } = parsePaginationQuery(req.query as Record<string, unknown>);
    const result = await auditReadService.listByResource(
      req.user!.organizationId,
      String(req.params.type),
      String(req.params.id),
      req.user!,
      page,
      limit,
    );
    return sendSuccess(res, result.logs, { meta: result.meta });
  }
}

export const auditController = new AuditController();
