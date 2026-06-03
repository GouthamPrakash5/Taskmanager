import { Types } from 'mongoose';
import { salaryRepository } from '@modules/hr/infrastructure/repositories/salary.repository';
import { userRepository } from '@modules/users/infrastructure/repositories/user.repository';
import { ISalaryComponent } from '@modules/hr/infrastructure/models/salaryComponent.model';
import { ISalarySlip } from '@modules/hr/infrastructure/models/salarySlip.model';
import { accessControlService } from '@modules/rbac/application/services/accessControl.service';
import { AuthenticatedUser } from '@shared/types/common.types';
import { AuthorizationError, ConflictError, NotFoundError, ValidationError } from '@shared/errors/AppError';
import { Permissions } from '@shared/constants/permissions';
import { buildPaginationMeta } from '@shared/utils/pagination';

export interface SetSalaryComponentsInput {
  userId: string;
  effectiveFrom: string;
  components: {
    basic: number;
    hra: number;
    allowances?: { name: string; amount: number }[];
    deductions?: { name: string; amount: number }[];
  };
  currency?: string;
}

function calcSalaries(components: SetSalaryComponentsInput['components']) {
  const allowanceTotal = (components.allowances ?? []).reduce((s, a) => s + a.amount, 0);
  const deductionTotal = (components.deductions ?? []).reduce((s, d) => s + d.amount, 0);
  const grossSalary = components.basic + components.hra + allowanceTotal;
  const netSalary = grossSalary - deductionTotal;
  return { grossSalary, netSalary };
}

export class SalaryService {
  private formatComponent(c: ISalaryComponent) {
    return {
      id: c._id.toString(),
      userId: c.userId.toString(),
      effectiveFrom: c.effectiveFrom,
      components: c.components,
      grossSalary: c.grossSalary,
      netSalary: c.netSalary,
      currency: c.currency,
      isActive: c.isActive,
      createdAt: c.createdAt,
    };
  }

  private formatSlip(s: ISalarySlip) {
    return {
      id: s._id.toString(),
      userId: s.userId.toString(),
      month: s.month,
      year: s.year,
      grossSalary: s.grossSalary,
      netSalary: s.netSalary,
      s3Key: s.s3Key,
      generatedAt: s.generatedAt,
      createdAt: s.createdAt,
    };
  }

  async listComponents(organizationId: string, actor: AuthenticatedUser, page: number, limit: number) {
    if (!accessControlService.hasPermission(actor, Permissions.SALARY_READ_ALL)) {
      throw new AuthorizationError();
    }

    const { items, total } = await salaryRepository.findAllComponents(organizationId, page, limit);
    return { components: items.map((c) => this.formatComponent(c)), meta: buildPaginationMeta(total, page, limit) };
  }

  async getUserComponents(userId: string, organizationId: string, actor: AuthenticatedUser) {
    if (!accessControlService.hasPermission(actor, Permissions.SALARY_READ_ALL)) {
      throw new AuthorizationError();
    }

    const component = await salaryRepository.findActiveComponent(userId, organizationId);
    if (!component) throw new NotFoundError('Salary structure');
    return this.formatComponent(component);
  }

  async setComponents(organizationId: string, input: SetSalaryComponentsInput, actor: AuthenticatedUser) {
    if (!accessControlService.hasPermission(actor, Permissions.SALARY_READ_ALL)) {
      throw new AuthorizationError();
    }

    const user = await userRepository.findById(input.userId, organizationId);
    if (!user) throw new NotFoundError('User');

    const { grossSalary, netSalary } = calcSalaries(input.components);

    const component = await salaryRepository.upsertComponent({
      organizationId: organizationId as unknown as Types.ObjectId,
      userId: input.userId as unknown as Types.ObjectId,
      effectiveFrom: new Date(input.effectiveFrom),
      components: {
        basic: input.components.basic,
        hra: input.components.hra,
        allowances: input.components.allowances ?? [],
        deductions: input.components.deductions ?? [],
      },
      grossSalary,
      netSalary,
      currency: input.currency ?? 'USD',
      isActive: true,
    });

    return this.formatComponent(component);
  }

  async listMySlips(organizationId: string, actor: AuthenticatedUser, page: number, limit: number) {
    if (!accessControlService.hasPermission(actor, Permissions.SALARY_READ_OWN)) {
      throw new AuthorizationError();
    }

    const { items, total } = await salaryRepository.findSlipsByUser(actor.id, organizationId, page, limit);
    return { slips: items.map((s) => this.formatSlip(s)), meta: buildPaginationMeta(total, page, limit) };
  }

  async listAllSlips(organizationId: string, actor: AuthenticatedUser, page: number, limit: number) {
    if (!accessControlService.hasPermission(actor, Permissions.SALARY_READ_ALL)) {
      throw new AuthorizationError();
    }

    const { items, total } = await salaryRepository.findAllSlips(organizationId, page, limit);
    return { slips: items.map((s) => this.formatSlip(s)), meta: buildPaginationMeta(total, page, limit) };
  }

  async getSlipById(id: string, organizationId: string, actor: AuthenticatedUser) {
    const slip = await salaryRepository.findSlipById(id, organizationId);
    if (!slip) throw new NotFoundError('Salary slip');

    const isOwner = slip.userId.toString() === actor.id;
    if (!accessControlService.hasPermission(actor, Permissions.SALARY_READ_ALL) && !(accessControlService.hasPermission(actor, Permissions.SALARY_READ_OWN) && isOwner)) {
      throw new AuthorizationError();
    }

    return this.formatSlip(slip);
  }

  async downloadSlip(id: string, organizationId: string, actor: AuthenticatedUser) {
    const slip = await this.getSlipById(id, organizationId, actor);
    return {
      slipId: slip.id,
      downloadUrl: slip.s3Key ? `https://storage.example.com/${slip.s3Key}?presigned=true` : null,
      expiresIn: 3600,
    };
  }

  async generateSlip(userId: string, organizationId: string, month: number, year: number, actor: AuthenticatedUser) {
    if (!accessControlService.hasPermission(actor, Permissions.SALARY_GENERATE)) {
      throw new AuthorizationError();
    }

    if (month < 1 || month > 12) {
      throw new ValidationError('Invalid month', [{ field: 'month', message: 'Must be 1-12' }]);
    }

    const existing = await salaryRepository.findSlipByUserMonth(userId, organizationId, month, year);
    if (existing) throw new ConflictError('Salary slip already exists for this period');

    const component = await salaryRepository.findActiveComponent(userId, organizationId);
    if (!component) throw new NotFoundError('Salary structure');

    const s3Key = `salary-slips/${organizationId}/${userId}/${year}-${String(month).padStart(2, '0')}.pdf`;

    const slip = await salaryRepository.createSlip({
      organizationId: organizationId as unknown as Types.ObjectId,
      userId: userId as unknown as Types.ObjectId,
      month,
      year,
      components: component.components as unknown as Record<string, unknown>,
      grossSalary: component.grossSalary,
      netSalary: component.netSalary,
      s3Key,
      generatedBy: actor.id as unknown as Types.ObjectId,
      generatedAt: new Date(),
    });

    return this.formatSlip(slip);
  }

  async generateBatch(organizationId: string, month: number, year: number, actor: AuthenticatedUser) {
    if (!accessControlService.hasPermission(actor, Permissions.SALARY_GENERATE)) {
      throw new AuthorizationError();
    }

    const { items } = await salaryRepository.findAllComponents(organizationId, 1, 500);
    const generated = [];

    for (const component of items) {
      const userId = component.userId.toString();
      const exists = await salaryRepository.findSlipByUserMonth(userId, organizationId, month, year);
      if (exists) continue;

      const slip = await this.generateSlip(userId, organizationId, month, year, actor);
      generated.push(slip);
    }

    return { generated: generated.length, slips: generated };
  }
}

export const salaryService = new SalaryService();
