import { organizationRepository } from '@modules/organization/infrastructure/repositories/organization.repository';
import { accessControlService } from '@modules/rbac/application/services/accessControl.service';
import { AuthenticatedUser } from '@shared/types/common.types';
import { AuthorizationError, NotFoundError } from '@shared/errors/AppError';
import { Permissions } from '@shared/constants/permissions';

export interface UpdateOrganizationSettingsInput {
  timezone?: string;
  dateFormat?: string;
  workingHours?: { start: string; end: string };
  leavePolicy?: { annualDays: number };
}

export class SettingsService {
  async getOrganization(organizationId: string, actor: AuthenticatedUser) {
    if (!accessControlService.hasPermission(actor, Permissions.SETTINGS_MANAGE)) {
      throw new AuthorizationError();
    }

    const org = await organizationRepository.findById(organizationId);
    if (!org) throw new NotFoundError('Organization');

    return {
      id: org._id.toString(),
      name: org.name,
      slug: org.slug,
      plan: org.plan,
      settings: org.settings,
    };
  }

  async getOrganizationPublic(organizationId: string) {
    const org = await organizationRepository.findById(organizationId);
    if (!org) throw new NotFoundError('Organization');

    return {
      id: org._id.toString(),
      name: org.name,
      slug: org.slug,
      logo: null,
    };
  }

  async updateOrganization(organizationId: string, input: UpdateOrganizationSettingsInput, actor: AuthenticatedUser) {
    if (!accessControlService.hasPermission(actor, Permissions.SETTINGS_MANAGE)) {
      throw new AuthorizationError();
    }

    const org = await organizationRepository.findById(organizationId);
    if (!org) throw new NotFoundError('Organization');

    const settings = { ...org.settings };
    if (input.timezone) settings.timezone = input.timezone;
    if (input.dateFormat) settings.dateFormat = input.dateFormat;
    if (input.workingHours) settings.workingHours = input.workingHours;
    if (input.leavePolicy) settings.leavePolicy = input.leavePolicy;

    const updated = await organizationRepository.updateById(organizationId, { settings });
    return {
      id: updated!._id.toString(),
      name: updated!.name,
      slug: updated!.slug,
      plan: updated!.plan,
      settings: updated!.settings,
    };
  }
}

export const settingsService = new SettingsService();
