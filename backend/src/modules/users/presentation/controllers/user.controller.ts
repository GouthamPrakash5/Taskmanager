import { Request, Response } from 'express';
import { userService } from '../../application/services/user.service';
import { sendSuccess, sendNoContent } from '@shared/utils/apiResponse';
import { parsePaginationQuery } from '@shared/utils/pagination';
import {
  CreateUserInput,
  UpdateUserInput,
  UpdateProfileInput,
} from '../../application/services/user.service';

export class UserController {
  async list(req: Request, res: Response): Promise<Response> {
    const { page, limit, search } = parsePaginationQuery(req.query as Record<string, unknown>);
    const result = await userService.list(req.user!.organizationId, req.user!, page, limit, {
      search,
      roleSlug: req.query.role ? String(req.query.role) : undefined,
      departmentId: req.query.departmentId ? String(req.query.departmentId) : undefined,
      teamId: req.query.teamId ? String(req.query.teamId) : undefined,
      isActive: req.query.isActive !== undefined ? req.query.isActive === 'true' : undefined,
    });
    return sendSuccess(res, result.users, { meta: result.meta });
  }

  async getById(req: Request, res: Response): Promise<Response> {
    const user = await userService.getById(String(req.params.id), req.user!.organizationId, req.user!);
    return sendSuccess(res, user);
  }

  async create(req: Request, res: Response): Promise<Response> {
    const result = await userService.create(req.user!.organizationId, req.body as CreateUserInput, req.user!);
    return sendSuccess(res, result, { statusCode: 201, message: 'User created successfully' });
  }

  async update(req: Request, res: Response): Promise<Response> {
    const user = await userService.update(
      String(req.params.id),
      req.user!.organizationId,
      req.body as UpdateUserInput,
      req.user!,
    );
    return sendSuccess(res, user);
  }

  async assignRole(req: Request, res: Response): Promise<Response> {
    const user = await userService.assignRole(
      String(req.params.id),
      req.user!.organizationId,
      req.body.roleId,
      req.user!,
    );
    return sendSuccess(res, user, { message: 'Role assigned successfully' });
  }

  async setActive(req: Request, res: Response): Promise<Response> {
    const user = await userService.setActive(
      String(req.params.id),
      req.user!.organizationId,
      req.body.isActive,
      req.user!,
    );
    return sendSuccess(res, user);
  }

  async delete(req: Request, res: Response): Promise<Response> {
    await userService.delete(String(req.params.id), req.user!.organizationId, req.user!);
    return sendNoContent(res);
  }

  async getProfile(req: Request, res: Response): Promise<Response> {
    const profile = await userService.getProfile(String(req.params.id), req.user!.organizationId, req.user!);
    return sendSuccess(res, profile);
  }

  async updateProfile(req: Request, res: Response): Promise<Response> {
    const profile = await userService.updateProfile(
      String(req.params.id),
      req.user!.organizationId,
      req.body as UpdateProfileInput,
      req.user!,
    );
    return sendSuccess(res, profile);
  }

  async updateAvatar(req: Request, res: Response): Promise<Response> {
    const avatarKey = req.body.avatarKey as string;
    const user = await userService.updateAvatar(
      String(req.params.id),
      req.user!.organizationId,
      avatarKey,
      req.user!,
    );
    return sendSuccess(res, user);
  }
}

export const userController = new UserController();
