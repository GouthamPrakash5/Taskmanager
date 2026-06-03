import { Types } from 'mongoose';
import { teamRepository } from '@modules/organization/infrastructure/repositories/team.repository';
import { departmentRepository } from '@modules/organization/infrastructure/repositories/department.repository';
import { userRepository } from '@modules/users/infrastructure/repositories/user.repository';
import { ITeam } from '@modules/organization/infrastructure/models/team.model';
import { auditService } from '@modules/audit/application/services/audit.service';
import { AuthenticatedUser } from '@shared/types/common.types';
import { ConflictError, NotFoundError, ValidationError } from '@shared/errors/AppError';
import { AuditAction } from '@shared/constants/enums';
import { buildPaginationMeta } from '@shared/utils/pagination';

export interface CreateTeamInput {
  name: string;
  departmentId: string;
  leadId?: string;
  memberIds?: string[];
  description?: string;
}

export interface UpdateTeamInput {
  name?: string;
  departmentId?: string;
  leadId?: string | null;
  description?: string;
  isActive?: boolean;
}

export class TeamService {
  private formatMember(m: unknown) {
    if (!m || typeof m !== 'object' || !('_id' in (m as object))) return null;
    const member = m as { _id: { toString(): string }; firstName: string; lastName: string; email: string; roleSlug?: string };
    return {
      id: member._id.toString(),
      firstName: member.firstName,
      lastName: member.lastName,
      email: member.email,
      roleSlug: member.roleSlug,
    };
  }

  private format(team: ITeam) {
    const dept = team.departmentId as unknown as { _id?: { toString(): string }; name?: string; code?: string };
    const lead = team.leadId as unknown as { _id?: { toString(): string }; firstName?: string; lastName?: string; email?: string };

    return {
      id: team._id.toString(),
      name: team.name,
      departmentId: dept && typeof dept === 'object' && '_id' in dept ? dept._id!.toString() : team.departmentId.toString(),
      department:
        dept && typeof dept === 'object' && 'name' in dept
          ? { id: dept._id?.toString(), name: dept.name, code: dept.code }
          : null,
      leadId: lead && typeof lead === 'object' && '_id' in lead ? lead._id!.toString() : (team.leadId?.toString() ?? null),
      lead:
        lead && typeof lead === 'object' && 'email' in lead
          ? { id: lead._id?.toString(), firstName: lead.firstName, lastName: lead.lastName, email: lead.email }
          : null,
      members: (team.memberIds as unknown[]).map((m) => this.formatMember(m)).filter(Boolean),
      memberCount: team.memberIds.length,
      description: team.description,
      isActive: team.isActive,
      createdAt: team.createdAt,
      updatedAt: team.updatedAt,
    };
  }

  async list(
    organizationId: string,
    page: number,
    limit: number,
    search?: string,
    departmentId?: string,
    isActive?: boolean,
  ) {
    const { items, total } = await teamRepository.findByOrganization({
      organizationId,
      page,
      limit,
      search,
      departmentId,
      isActive,
    });
    return { teams: items.map((t) => this.format(t)), meta: buildPaginationMeta(total, page, limit) };
  }

  async getById(id: string, organizationId: string) {
    const team = await teamRepository.findById(id, organizationId);
    if (!team) throw new NotFoundError('Team');
    return this.format(team);
  }

  async create(organizationId: string, input: CreateTeamInput, actor: AuthenticatedUser) {
    const dept = await departmentRepository.findById(input.departmentId, organizationId);
    if (!dept) throw new ValidationError('Invalid department', [{ field: 'departmentId', message: 'Department not found' }]);

    if (await teamRepository.existsByName(organizationId, input.departmentId, input.name)) {
      throw new ConflictError('Team name already exists in this department');
    }

    const team = await teamRepository.create({
      organizationId: organizationId as unknown as ITeam['organizationId'],
      departmentId: input.departmentId as unknown as ITeam['departmentId'],
      name: input.name,
      leadId: input.leadId as unknown as ITeam['leadId'],
      memberIds: (input.memberIds ?? []).map((id) => new Types.ObjectId(id)),
      description: input.description ?? '',
    });

    await auditService.log({
      organizationId,
      actorId: actor.id,
      actorEmail: actor.email,
      action: AuditAction.CREATE,
      resource: 'teams',
      resourceId: team._id.toString(),
    });

    const populated = await teamRepository.findById(team._id.toString(), organizationId);
    return this.format(populated!);
  }

  async update(id: string, organizationId: string, input: UpdateTeamInput, actor: AuthenticatedUser) {
    const existing = await teamRepository.findById(id, organizationId);
    if (!existing) throw new NotFoundError('Team');

    const departmentId = input.departmentId ?? existing.departmentId.toString();
    if (input.departmentId) {
      const dept = await departmentRepository.findById(input.departmentId, organizationId);
      if (!dept) throw new ValidationError('Invalid department', [{ field: 'departmentId', message: 'Department not found' }]);
    }

    if (input.name && (await teamRepository.existsByName(organizationId, departmentId, input.name, id))) {
      throw new ConflictError('Team name already exists in this department');
    }

    const updated = await teamRepository.updateById(id, organizationId, input);
    await auditService.log({
      organizationId,
      actorId: actor.id,
      actorEmail: actor.email,
      action: AuditAction.UPDATE,
      resource: 'teams',
      resourceId: id,
    });

    return this.format(updated!);
  }

  async delete(id: string, organizationId: string, actor: AuthenticatedUser) {
    const existing = await teamRepository.findById(id, organizationId);
    if (!existing) throw new NotFoundError('Team');

    const userCount = await userRepository.countByTeam(id);
    if (userCount > 0) {
      throw new ConflictError(`Cannot delete team with ${userCount} assigned user(s)`);
    }

    await teamRepository.softDelete(id, organizationId);
    await auditService.log({
      organizationId,
      actorId: actor.id,
      actorEmail: actor.email,
      action: AuditAction.DELETE,
      resource: 'teams',
      resourceId: id,
    });
  }

  async addMembers(id: string, organizationId: string, memberIds: string[], actor: AuthenticatedUser) {
    const team = await teamRepository.findById(id, organizationId);
    if (!team) throw new NotFoundError('Team');

    for (const memberId of memberIds) {
      const user = await userRepository.findById(memberId, organizationId);
      if (!user) {
        throw new ValidationError('Invalid member', [{ field: 'memberIds', message: `User ${memberId} not found` }]);
      }
    }

    const updated = await teamRepository.addMembers(id, organizationId, memberIds);

    for (const memberId of memberIds) {
      await userRepository.updateById(memberId, organizationId, {
        teamId: id as unknown as Types.ObjectId,
        departmentId: team.departmentId,
      });
    }

    await auditService.log({
      organizationId,
      actorId: actor.id,
      actorEmail: actor.email,
      action: AuditAction.UPDATE,
      resource: 'teams',
      resourceId: id,
      metadata: { action: 'add_members', memberIds },
    });

    return this.format(updated!);
  }

  async removeMember(id: string, organizationId: string, userId: string, actor: AuthenticatedUser) {
    const team = await teamRepository.findById(id, organizationId);
    if (!team) throw new NotFoundError('Team');

    await teamRepository.removeMember(id, organizationId, userId);
    await userRepository.updateById(userId, organizationId, { teamId: null });

    await auditService.log({
      organizationId,
      actorId: actor.id,
      actorEmail: actor.email,
      action: AuditAction.UPDATE,
      resource: 'teams',
      resourceId: id,
      metadata: { action: 'remove_member', userId },
    });

    const updated = await teamRepository.findById(id, organizationId);
    return this.format(updated!);
  }
}

export const teamService = new TeamService();
