import { Request, Response } from 'express';
import { settingsService } from '../../application/services/settings.service';
import { sendSuccess } from '@shared/utils/apiResponse';
import { UpdateOrganizationSettingsInput } from '../../application/services/settings.service';

export class SettingsController {
  async getOrganization(req: Request, res: Response): Promise<Response> {
    const data = await settingsService.getOrganization(req.user!.organizationId, req.user!);
    return sendSuccess(res, data);
  }

  async getOrganizationPublic(req: Request, res: Response): Promise<Response> {
    const data = await settingsService.getOrganizationPublic(req.user!.organizationId);
    return sendSuccess(res, data);
  }

  async updateOrganization(req: Request, res: Response): Promise<Response> {
    const data = await settingsService.updateOrganization(
      req.user!.organizationId,
      req.body as UpdateOrganizationSettingsInput,
      req.user!,
    );
    return sendSuccess(res, data);
  }
}

export const settingsController = new SettingsController();
