import { Request, Response } from 'express';
import { roleService } from '../../application/services/role.service';
import { sendSuccess, sendNoContent } from '@shared/utils/apiResponse';
import { parsePaginationQuery } from '@shared/utils/pagination';
import { CreateRoleInput, UpdateRoleInput } from '../../application/validators/rbac.validators';

export class RoleController {
  async list(req: Request, res: Response): Promise<Response> {
    const { page, limit, search } = parsePaginationQuery(req.query as Record<string, unknown>);
    const result = await roleService.list(req.user!.organizationId, page, limit, search);

    return sendSuccess(res, result.roles, { meta: result.meta });
  }

  async getById(req: Request, res: Response): Promise<Response> {
    const role = await roleService.getById(String(req.params.id), req.user!.organizationId);
    return sendSuccess(res, role);
  }

  async create(req: Request, res: Response): Promise<Response> {
    const role = await roleService.create(
      req.user!.organizationId,
      req.body as CreateRoleInput,
      req.user!,
    );
    return sendSuccess(res, role, { statusCode: 201, message: 'Role created successfully' });
  }

  async update(req: Request, res: Response): Promise<Response> {
    const role = await roleService.update(
      String(req.params.id),
      req.user!.organizationId,
      req.body as UpdateRoleInput,
      req.user!,
    );
    return sendSuccess(res, role, { message: 'Role updated successfully' });
  }

  async delete(req: Request, res: Response): Promise<Response> {
    await roleService.delete(String(req.params.id), req.user!.organizationId, req.user!);
    return sendNoContent(res);
  }
}

export const roleController = new RoleController();
