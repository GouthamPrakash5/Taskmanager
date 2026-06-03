import { Request, Response } from 'express';
import { departmentService } from '../../application/services/department.service';
import { sendSuccess, sendNoContent } from '@shared/utils/apiResponse';
import { parsePaginationQuery } from '@shared/utils/pagination';
import { CreateDepartmentInput, UpdateDepartmentInput } from '../../application/services/department.service';

export class DepartmentController {
  async list(req: Request, res: Response): Promise<Response> {
    const { page, limit, search } = parsePaginationQuery(req.query as Record<string, unknown>);
    const isActive = req.query.isActive !== undefined ? req.query.isActive === 'true' : undefined;
    const result = await departmentService.list(req.user!.organizationId, page, limit, search, isActive);
    return sendSuccess(res, result.departments, { meta: result.meta });
  }

  async getById(req: Request, res: Response): Promise<Response> {
    const dept = await departmentService.getById(String(req.params.id), req.user!.organizationId);
    return sendSuccess(res, dept);
  }

  async create(req: Request, res: Response): Promise<Response> {
    const dept = await departmentService.create(
      req.user!.organizationId,
      req.body as CreateDepartmentInput,
      req.user!,
    );
    return sendSuccess(res, dept, { statusCode: 201 });
  }

  async update(req: Request, res: Response): Promise<Response> {
    const dept = await departmentService.update(
      String(req.params.id),
      req.user!.organizationId,
      req.body as UpdateDepartmentInput,
      req.user!,
    );
    return sendSuccess(res, dept);
  }

  async delete(req: Request, res: Response): Promise<Response> {
    await departmentService.delete(String(req.params.id), req.user!.organizationId, req.user!);
    return sendNoContent(res);
  }
}

export const departmentController = new DepartmentController();
