import { Request, Response } from 'express';
import { analyticsService } from '../../application/services/analytics.service';
import { sendSuccess } from '@shared/utils/apiResponse';

export class AnalyticsController {
  async admin(req: Request, res: Response): Promise<Response> {
    const data = await analyticsService.getAdminDashboard(req.user!.organizationId, req.user!);
    return sendSuccess(res, data);
  }

  async hr(req: Request, res: Response): Promise<Response> {
    const data = await analyticsService.getHrDashboard(req.user!.organizationId, req.user!);
    return sendSuccess(res, data);
  }

  async teamLead(req: Request, res: Response): Promise<Response> {
    const data = await analyticsService.getTeamLeadDashboard(req.user!.organizationId, req.user!);
    return sendSuccess(res, data);
  }

  async member(req: Request, res: Response): Promise<Response> {
    const data = await analyticsService.getMemberDashboard(req.user!.organizationId, req.user!);
    return sendSuccess(res, data);
  }

  async client(req: Request, res: Response): Promise<Response> {
    const data = await analyticsService.getClientDashboard(req.user!.organizationId, req.user!);
    return sendSuccess(res, data);
  }

  async project(req: Request, res: Response): Promise<Response> {
    const data = await analyticsService.getProjectAnalytics(String(req.params.id), req.user!.organizationId, req.user!);
    return sendSuccess(res, data);
  }

  async tasks(req: Request, res: Response): Promise<Response> {
    const data = await analyticsService.getTaskAnalytics(req.user!.organizationId, req.user!);
    return sendSuccess(res, data);
  }

  async tickets(req: Request, res: Response): Promise<Response> {
    const data = await analyticsService.getTicketAnalytics(req.user!.organizationId, req.user!);
    return sendSuccess(res, data);
  }

  async attendance(req: Request, res: Response): Promise<Response> {
    const data = await analyticsService.getAttendanceAnalytics(req.user!.organizationId, req.user!);
    return sendSuccess(res, data);
  }

  async workload(req: Request, res: Response): Promise<Response> {
    const data = await analyticsService.getTeamLeadDashboard(req.user!.organizationId, req.user!);
    return sendSuccess(res, data);
  }
}

export const analyticsController = new AnalyticsController();
