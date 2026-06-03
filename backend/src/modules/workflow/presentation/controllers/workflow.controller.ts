import { Request, Response } from 'express';
import { workflowService } from '../../application/services/workflow.service';
import { sendSuccess } from '@shared/utils/apiResponse';

export class WorkflowController {
  async listByProject(req: Request, res: Response): Promise<Response> {
    const stages = await workflowService.listByProject(String(req.params.projectId), req.user!.organizationId, req.user!);
    return sendSuccess(res, stages);
  }

  async init(req: Request, res: Response): Promise<Response> {
    const stages = await workflowService.init(String(req.params.projectId), req.user!.organizationId, req.user!);
    return sendSuccess(res, stages, { statusCode: 201 });
  }

  async getStage(req: Request, res: Response): Promise<Response> {
    const stage = await workflowService.getStage(String(req.params.id), req.user!.organizationId, req.user!);
    return sendSuccess(res, stage);
  }

  async start(req: Request, res: Response): Promise<Response> {
    const stage = await workflowService.start(String(req.params.id), req.user!.organizationId, req.user!);
    return sendSuccess(res, stage);
  }

  async submit(req: Request, res: Response): Promise<Response> {
    const stage = await workflowService.submit(String(req.params.id), req.user!.organizationId, req.body.notes ?? '', req.user!);
    return sendSuccess(res, stage);
  }

  async approve(req: Request, res: Response): Promise<Response> {
    const stage = await workflowService.approve(String(req.params.id), req.user!.organizationId, req.body.comments ?? '', req.user!, false);
    return sendSuccess(res, stage);
  }

  async approveClient(req: Request, res: Response): Promise<Response> {
    const stage = await workflowService.approve(String(req.params.id), req.user!.organizationId, req.body.comments ?? '', req.user!, true);
    return sendSuccess(res, stage);
  }

  async reject(req: Request, res: Response): Promise<Response> {
    const stage = await workflowService.reject(String(req.params.id), req.user!.organizationId, req.body.comments ?? '', req.user!);
    return sendSuccess(res, stage);
  }

  async rework(req: Request, res: Response): Promise<Response> {
    const stage = await workflowService.rework(String(req.params.id), req.user!.organizationId, req.body.comments ?? '', req.user!);
    return sendSuccess(res, stage);
  }

  async listApprovals(req: Request, res: Response): Promise<Response> {
    const approvals = await workflowService.listApprovals(String(req.params.id), req.user!.organizationId, req.user!);
    return sendSuccess(res, approvals);
  }
}

export const workflowController = new WorkflowController();
