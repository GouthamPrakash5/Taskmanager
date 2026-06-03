import { Request, Response } from 'express';
import { sprintService } from '../../application/services/sprint.service';
import { sendSuccess } from '@shared/utils/apiResponse';
import { CreateSprintInput, UpdateSprintInput } from '../../application/services/sprint.service';

export class SprintController {
  async listByProject(req: Request, res: Response): Promise<Response> {
    const sprints = await sprintService.listByProject(
      String(req.params.projectId),
      req.user!.organizationId,
      req.user!,
    );
    return sendSuccess(res, sprints);
  }

  async getById(req: Request, res: Response): Promise<Response> {
    const sprint = await sprintService.getById(String(req.params.id), req.user!.organizationId, req.user!);
    return sendSuccess(res, sprint);
  }

  async create(req: Request, res: Response): Promise<Response> {
    const sprint = await sprintService.create(
      String(req.params.projectId),
      req.user!.organizationId,
      req.body as CreateSprintInput,
      req.user!,
    );
    return sendSuccess(res, sprint, { statusCode: 201 });
  }

  async update(req: Request, res: Response): Promise<Response> {
    const sprint = await sprintService.update(
      String(req.params.id),
      req.user!.organizationId,
      req.body as UpdateSprintInput,
      req.user!,
    );
    return sendSuccess(res, sprint);
  }

  async activate(req: Request, res: Response): Promise<Response> {
    const sprint = await sprintService.activate(String(req.params.id), req.user!.organizationId, req.user!);
    return sendSuccess(res, sprint);
  }

  async close(req: Request, res: Response): Promise<Response> {
    const sprint = await sprintService.close(String(req.params.id), req.user!.organizationId, req.user!);
    return sendSuccess(res, sprint);
  }

  async board(req: Request, res: Response): Promise<Response> {
    const data = await sprintService.getBoard(String(req.params.id), req.user!.organizationId, req.user!);
    return sendSuccess(res, data);
  }

  async burndown(req: Request, res: Response): Promise<Response> {
    const data = await sprintService.getBurndown(String(req.params.id), req.user!.organizationId, req.user!);
    return sendSuccess(res, data);
  }

  async metrics(req: Request, res: Response): Promise<Response> {
    const data = await sprintService.getMetrics(String(req.params.id), req.user!.organizationId, req.user!);
    return sendSuccess(res, data);
  }
}

export const sprintController = new SprintController();
