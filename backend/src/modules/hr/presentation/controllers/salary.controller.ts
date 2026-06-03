import { Request, Response } from 'express';
import { salaryService } from '../../application/services/salary.service';
import { sendSuccess } from '@shared/utils/apiResponse';
import { parsePaginationQuery } from '@shared/utils/pagination';
import { SetSalaryComponentsInput } from '../../application/services/salary.service';

export class SalaryController {
  async listComponents(req: Request, res: Response): Promise<Response> {
    const { page, limit } = parsePaginationQuery(req.query as Record<string, unknown>);
    const result = await salaryService.listComponents(req.user!.organizationId, req.user!, page, limit);
    return sendSuccess(res, result.components, { meta: result.meta });
  }

  async getUserComponents(req: Request, res: Response): Promise<Response> {
    const component = await salaryService.getUserComponents(String(req.params.userId), req.user!.organizationId, req.user!);
    return sendSuccess(res, component);
  }

  async setComponents(req: Request, res: Response): Promise<Response> {
    const component = await salaryService.setComponents(req.user!.organizationId, req.body as SetSalaryComponentsInput, req.user!);
    return sendSuccess(res, component, { statusCode: 201 });
  }

  async listMySlips(req: Request, res: Response): Promise<Response> {
    const { page, limit } = parsePaginationQuery(req.query as Record<string, unknown>);
    const result = await salaryService.listMySlips(req.user!.organizationId, req.user!, page, limit);
    return sendSuccess(res, result.slips, { meta: result.meta });
  }

  async listAllSlips(req: Request, res: Response): Promise<Response> {
    const { page, limit } = parsePaginationQuery(req.query as Record<string, unknown>);
    const result = await salaryService.listAllSlips(req.user!.organizationId, req.user!, page, limit);
    return sendSuccess(res, result.slips, { meta: result.meta });
  }

  async getSlipById(req: Request, res: Response): Promise<Response> {
    const slip = await salaryService.getSlipById(String(req.params.id), req.user!.organizationId, req.user!);
    return sendSuccess(res, slip);
  }

  async downloadSlip(req: Request, res: Response): Promise<Response> {
    const data = await salaryService.downloadSlip(String(req.params.id), req.user!.organizationId, req.user!);
    return sendSuccess(res, data);
  }

  async generateBatch(req: Request, res: Response): Promise<Response> {
    const result = await salaryService.generateBatch(
      req.user!.organizationId,
      req.body.month,
      req.body.year,
      req.user!,
    );
    return sendSuccess(res, result, { statusCode: 201 });
  }

  async generateForUser(req: Request, res: Response): Promise<Response> {
    const slip = await salaryService.generateSlip(
      String(req.params.userId),
      req.user!.organizationId,
      req.body.month,
      req.body.year,
      req.user!,
    );
    return sendSuccess(res, slip, { statusCode: 201 });
  }
}

export const salaryController = new SalaryController();
