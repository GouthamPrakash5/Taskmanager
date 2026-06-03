import { departmentRepository } from '@modules/organization/infrastructure/repositories/department.repository';
import { userRepository } from '@modules/users/infrastructure/repositories/user.repository';
import { IDepartment } from '@modules/organization/infrastructure/models/department.model';
import { auditService } from '@modules/audit/application/services/audit.service';
import { AuthenticatedUser } from '@shared/types/common.types';
import { ConflictError, NotFoundError } from '@shared/errors/AppError';
import { AuditAction } from '@shared/constants/enums';
import { buildPaginationMeta } from '@shared/utils/pagination';

export interface CreateDepartmentInput {
  name: string;
  code: string;
  headId?: string;
  description?: string;
}

export interface UpdateDepartmentInput {
  name?: string;
  code?: string;
  headId?: string | null;
  description?: string;
  isActive?: boolean;
}

export class DepartmentService {
  private format(dept: IDepartment) {
    const head = dept.headId as unknown as {
      _id?: { toString(): string };
      firstName?: string;
      lastName?: string;
      email?: string;
    } | null;

    return {
      id: dept._id.toString(),
      name: dept.name,
      code: dept.code,
      headId:
        head && typeof head === 'object' && '_id' in head
          ? head._id!.toString()
          : (dept.headId?.toString() ?? null),
      head:
        head && typeof head === 'object' && 'email' in head
          ? { id: head._id?.toString(), firstName: head.firstName, lastName: head.lastName, email: head.email }
          : null,
      description: dept.description,
      isActive: dept.isActive,
      createdAt: dept.createdAt,
      updatedAt: dept.updatedAt,
    };
  }

  async list(organizationId: string, page: number, limit: number, search?: string, isActive?: boolean) {
    const { items, total } = await departmentRepository.findByOrganization({
      organizationId,
      page,
      limit,
      search,
      isActive,
    });
    return { departments: items.map((d) => this.format(d)), meta: buildPaginationMeta(total, page, limit) };
  }

  async getById(id: string, organizationId: string) {
    const dept = await departmentRepository.findById(id, organizationId);
    if (!dept) throw new NotFoundError('Department');
    return this.format(dept);
  }

  async create(organizationId: string, input: CreateDepartmentInput, actor: AuthenticatedUser) {
    if (await departmentRepository.existsByName(organizationId, input.name)) {
      throw new ConflictError('Department name already exists');
    }
    if (await departmentRepository.existsByCode(organizationId, input.code)) {
      throw new ConflictError('Department code already exists');
    }

    const dept = await departmentRepository.create({
      organizationId: organizationId as unknown as IDepartment['organizationId'],
      name: input.name,
      code: input.code.toUpperCase(),
      headId: input.headId as unknown as IDepartment['headId'],
      description: input.description ?? '',
    });

    await auditService.log({
      organizationId,
      actorId: actor.id,
      actorEmail: actor.email,
      action: AuditAction.CREATE,
      resource: 'departments',
      resourceId: dept._id.toString(),
    });

    return this.format(dept);
  }

  async update(id: string, organizationId: string, input: UpdateDepartmentInput, actor: AuthenticatedUser) {
    const existing = await departmentRepository.findById(id, organizationId);
    if (!existing) throw new NotFoundError('Department');

    if (input.name && (await departmentRepository.existsByName(organizationId, input.name, id))) {
      throw new ConflictError('Department name already exists');
    }
    if (input.code && (await departmentRepository.existsByCode(organizationId, input.code, id))) {
      throw new ConflictError('Department code already exists');
    }

    const updated = await departmentRepository.updateById(id, organizationId, {
      ...input,
      ...(input.code ? { code: input.code.toUpperCase() } : {}),
    });

    await auditService.log({
      organizationId,
      actorId: actor.id,
      actorEmail: actor.email,
      action: AuditAction.UPDATE,
      resource: 'departments',
      resourceId: id,
    });

    return this.format(updated!);
  }

  async delete(id: string, organizationId: string, actor: AuthenticatedUser) {
    const existing = await departmentRepository.findById(id, organizationId);
    if (!existing) throw new NotFoundError('Department');

    const userCount = await userRepository.countByDepartment(id);
    if (userCount > 0) {
      throw new ConflictError(`Cannot delete department with ${userCount} assigned user(s)`);
    }

    await departmentRepository.softDelete(id, organizationId);

    await auditService.log({
      organizationId,
      actorId: actor.id,
      actorEmail: actor.email,
      action: AuditAction.DELETE,
      resource: 'departments',
      resourceId: id,
    });
  }
}

export const departmentService = new DepartmentService();
