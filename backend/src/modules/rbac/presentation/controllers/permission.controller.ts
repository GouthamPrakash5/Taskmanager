import { Request, Response } from 'express';
import { permissionService } from '../../application/services/permission.service';
import { sendSuccess } from '@shared/utils/apiResponse';

export class PermissionController {
  async list(_req: Request, res: Response): Promise<Response> {
    const result = await permissionService.listAll();
    return sendSuccess(res, result);
  }
}

export const permissionController = new PermissionController();
