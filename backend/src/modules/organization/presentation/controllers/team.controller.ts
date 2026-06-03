import { Request, Response } from 'express';
import { teamService } from '../../application/services/team.service';
import { sendSuccess, sendNoContent } from '@shared/utils/apiResponse';
import { parsePaginationQuery } from '@shared/utils/pagination';
import { CreateTeamInput, UpdateTeamInput } from '../../application/services/team.service';

export class TeamController {
  async list(req: Request, res: Response): Promise<Response> {
    const { page, limit, search } = parsePaginationQuery(req.query as Record<string, unknown>);
    const departmentId = req.query.departmentId ? String(req.query.departmentId) : undefined;
    const isActive = req.query.isActive !== undefined ? req.query.isActive === 'true' : undefined;
    const result = await teamService.list(req.user!.organizationId, page, limit, search, departmentId, isActive);
    return sendSuccess(res, result.teams, { meta: result.meta });
  }

  async getById(req: Request, res: Response): Promise<Response> {
    const team = await teamService.getById(String(req.params.id), req.user!.organizationId);
    return sendSuccess(res, team);
  }

  async create(req: Request, res: Response): Promise<Response> {
    const team = await teamService.create(req.user!.organizationId, req.body as CreateTeamInput, req.user!);
    return sendSuccess(res, team, { statusCode: 201 });
  }

  async update(req: Request, res: Response): Promise<Response> {
    const team = await teamService.update(
      String(req.params.id),
      req.user!.organizationId,
      req.body as UpdateTeamInput,
      req.user!,
    );
    return sendSuccess(res, team);
  }

  async delete(req: Request, res: Response): Promise<Response> {
    await teamService.delete(String(req.params.id), req.user!.organizationId, req.user!);
    return sendNoContent(res);
  }

  async addMembers(req: Request, res: Response): Promise<Response> {
    const team = await teamService.addMembers(
      String(req.params.id),
      req.user!.organizationId,
      req.body.memberIds,
      req.user!,
    );
    return sendSuccess(res, team);
  }

  async removeMember(req: Request, res: Response): Promise<Response> {
    const team = await teamService.removeMember(
      String(req.params.id),
      req.user!.organizationId,
      String(req.params.userId),
      req.user!,
    );
    return sendSuccess(res, team);
  }
}

export const teamController = new TeamController();
