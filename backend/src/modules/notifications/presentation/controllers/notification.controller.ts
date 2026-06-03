import { Request, Response } from 'express';
import { notificationService } from '../../application/services/notification.service';
import { sendSuccess, sendNoContent } from '@shared/utils/apiResponse';
import { parsePaginationQuery } from '@shared/utils/pagination';

export class NotificationController {
  async list(req: Request, res: Response): Promise<Response> {
    const { page, limit } = parsePaginationQuery(req.query as Record<string, unknown>);
    const isRead = req.query.isRead === 'true' ? true : req.query.isRead === 'false' ? false : undefined;
    const result = await notificationService.list(req.user!.organizationId, req.user!, page, limit, isRead);
    return sendSuccess(res, result.notifications, { meta: result.meta });
  }

  async unreadCount(req: Request, res: Response): Promise<Response> {
    const data = await notificationService.unreadCount(req.user!.organizationId, req.user!);
    return sendSuccess(res, data);
  }

  async markRead(req: Request, res: Response): Promise<Response> {
    const notification = await notificationService.markRead(String(req.params.id), req.user!.organizationId, req.user!);
    return sendSuccess(res, notification);
  }

  async markAllRead(req: Request, res: Response): Promise<Response> {
    const data = await notificationService.markAllRead(req.user!.organizationId, req.user!);
    return sendSuccess(res, data);
  }

  async dismiss(req: Request, res: Response): Promise<Response> {
    await notificationService.dismiss(String(req.params.id), req.user!.organizationId, req.user!);
    return sendNoContent(res);
  }

  async getPreferences(req: Request, res: Response): Promise<Response> {
    const prefs = await notificationService.getPreferences(req.user!.organizationId, req.user!);
    return sendSuccess(res, prefs);
  }

  async updatePreferences(req: Request, res: Response): Promise<Response> {
    const prefs = await notificationService.updatePreferences(req.user!.organizationId, req.user!, req.body);
    return sendSuccess(res, prefs);
  }
}

export const notificationController = new NotificationController();
