import crypto from 'crypto';
import { Types } from 'mongoose';
import { userRepository } from '@modules/users/infrastructure/repositories/user.repository';
import { employeeProfileRepository } from '@modules/users/infrastructure/repositories/employeeProfile.repository';
import { roleRepository } from '@modules/rbac/infrastructure/repositories/role.repository';
import { departmentRepository } from '@modules/organization/infrastructure/repositories/department.repository';
import { teamRepository } from '@modules/organization/infrastructure/repositories/team.repository';
import { passwordService } from '@modules/auth/application/services/password.service';
import { sessionService } from '@modules/auth/application/services/session.service';
import { roleService } from '@modules/rbac/application/services/role.service';
import { mailerService } from '@infrastructure/email/mailer.service';
import { auditService } from '@modules/audit/application/services/audit.service';
import { accessControlService } from '@modules/rbac/application/services/accessControl.service';
import { IUser } from '@modules/users/infrastructure/models/user.model';
import { IEmployeeProfile } from '@modules/users/infrastructure/models/employeeProfile.model';
import { AuthenticatedUser } from '@shared/types/common.types';
import {
  AuthorizationError,
  ConflictError,
  NotFoundError,
  ValidationError,
} from '@shared/errors/AppError';
import { AuditAction, UserRole } from '@shared/constants/enums';
import { Permissions } from '@shared/constants/permissions';
import { buildPaginationMeta } from '@shared/utils/pagination';
import { organizationRepository } from '@modules/organization/infrastructure/repositories/organization.repository';

export interface CreateUserInput {
  email: string;
  firstName: string;
  lastName: string;
  roleId: string;
  departmentId?: string;
  teamId?: string;
  managerId?: string;
  phone?: string;
  password?: string;
  sendWelcomeEmail?: boolean;
}

export interface UpdateUserInput {
  firstName?: string;
  lastName?: string;
  phone?: string;
  departmentId?: string | null;
  teamId?: string | null;
  managerId?: string | null;
  preferences?: IUser['preferences'];
}

export interface UpdateProfileInput {
  dateOfJoining?: string;
  dateOfBirth?: string;
  gender?: string;
  address?: IEmployeeProfile['address'];
  emergencyContact?: IEmployeeProfile['emergencyContact'];
  designation?: string;
  employmentType?: string;
}

function generateTempPassword(): string {
  const base = crypto.randomBytes(8).toString('base64url');
  return `${base}A1!`;
}

export class UserService {
  private formatUser(user: IUser) {
    const role = user.roleId as unknown as { _id?: { toString(): string }; name?: string; slug?: string };
    return {
      id: user._id.toString(),
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      fullName: user.fullName,
      phone: user.phone,
      avatar: user.avatar,
      roleId: role && typeof role === 'object' && '_id' in role ? role._id!.toString() : user.roleId.toString(),
      roleSlug: user.roleSlug,
      role:
        role && typeof role === 'object' && 'name' in role
          ? { id: role._id?.toString(), name: role.name, slug: role.slug }
          : null,
      departmentId: user.departmentId?.toString() ?? null,
      teamId: user.teamId?.toString() ?? null,
      managerId: user.managerId?.toString() ?? null,
      isActive: user.isActive,
      emailVerified: user.emailVerified,
      lastLoginAt: user.lastLoginAt,
      preferences: user.preferences,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }

  private formatProfile(profile: IEmployeeProfile) {
    return {
      id: profile._id.toString(),
      userId: profile.userId.toString(),
      employeeId: profile.employeeId,
      dateOfJoining: profile.dateOfJoining,
      dateOfBirth: profile.dateOfBirth,
      gender: profile.gender,
      address: profile.address,
      emergencyContact: profile.emergencyContact,
      designation: profile.designation,
      employmentType: profile.employmentType,
      createdAt: profile.createdAt,
      updatedAt: profile.updatedAt,
    };
  }

  private canReadUser(
    actor: AuthenticatedUser,
    targetUserId: string,
    targetManagerId?: string | null,
  ): boolean {
    if (actor.id === targetUserId && accessControlService.hasPermission(actor, Permissions.USERS_READ_OWN)) {
      return true;
    }

    if (!accessControlService.hasPermission(actor, Permissions.USERS_READ)) {
      return false;
    }

    if (actor.roleSlug === UserRole.TEAM_LEAD) {
      return targetManagerId === actor.id;
    }

    return true;
  }

  async list(
    organizationId: string,
    actor: AuthenticatedUser,
    page: number,
    limit: number,
    filters: {
      search?: string;
      roleSlug?: string;
      departmentId?: string;
      teamId?: string;
      isActive?: boolean;
    },
  ) {
    if (!accessControlService.hasAnyPermission(actor, [Permissions.USERS_READ, Permissions.USERS_READ_OWN])) {
      throw new AuthorizationError();
    }

    const query: Parameters<typeof userRepository.findByOrganization>[0] = {
      organizationId,
      page,
      limit,
      ...filters,
    };

    if (!accessControlService.hasPermission(actor, Permissions.USERS_READ)) {
      query.managerId = actor.id;
    }

    const { users, total } = await userRepository.findByOrganization(query);
    return { users: users.map((u) => this.formatUser(u)), meta: buildPaginationMeta(total, page, limit) };
  }

  async getById(id: string, organizationId: string, actor: AuthenticatedUser) {
    const user = await userRepository.findById(id, organizationId);
    if (!user) throw new NotFoundError('User');

    if (!this.canReadUser(actor, id, user.managerId?.toString())) {
      throw new AuthorizationError();
    }

    return this.formatUser(user);
  }

  async create(organizationId: string, input: CreateUserInput, actor: AuthenticatedUser) {
    if (!accessControlService.hasPermission(actor, Permissions.USERS_CREATE)) {
      throw new AuthorizationError();
    }

    if (await userRepository.existsByEmail(organizationId, input.email)) {
      throw new ConflictError('User with this email already exists');
    }

    const role = await roleRepository.findById(input.roleId);
    if (!role || role.organizationId?.toString() !== organizationId) {
      throw new ValidationError('Invalid role', [{ field: 'roleId', message: 'Role not found' }]);
    }

    if (input.departmentId) {
      const dept = await departmentRepository.findById(input.departmentId, organizationId);
      if (!dept) throw new ValidationError('Invalid department', [{ field: 'departmentId', message: 'Not found' }]);
    }

    if (input.teamId) {
      const team = await teamRepository.findById(input.teamId, organizationId);
      if (!team) throw new ValidationError('Invalid team', [{ field: 'teamId', message: 'Not found' }]);
    }

    const tempPassword = input.password ?? generateTempPassword();
    const passwordHash = input.password
      ? await passwordService.hash(input.password)
      : await passwordService.hashWithoutValidation(tempPassword);

    const user = await userRepository.create({
      organizationId: organizationId as unknown as IUser['organizationId'],
      email: input.email.toLowerCase(),
      passwordHash,
      firstName: input.firstName,
      lastName: input.lastName,
      phone: input.phone ?? null,
      roleId: role._id,
      roleSlug: role.slug,
      departmentId: input.departmentId as unknown as IUser['departmentId'],
      teamId: input.teamId as unknown as IUser['teamId'],
      managerId: input.managerId as unknown as IUser['managerId'],
      emailVerified: false,
    });

    const employeeId = await employeeProfileRepository.getNextEmployeeId(organizationId);
    await employeeProfileRepository.create({
      organizationId: organizationId as unknown as IEmployeeProfile['organizationId'],
      userId: user._id,
      employeeId,
    });

    if (input.teamId) {
      await teamRepository.addMembers(input.teamId, organizationId, [user._id.toString()]);
    }

    if (input.sendWelcomeEmail !== false) {
      const org = await organizationRepository.findById(organizationId);
      await mailerService.sendWelcomeEmail(user.email, user.firstName, org?.name ?? 'Organization');
    }

    await auditService.log({
      organizationId,
      actorId: actor.id,
      actorEmail: actor.email,
      action: AuditAction.CREATE,
      resource: 'users',
      resourceId: user._id.toString(),
    });

    const populated = await userRepository.findById(user._id.toString(), organizationId);
    return { user: this.formatUser(populated!), temporaryPassword: input.password ? undefined : tempPassword };
  }

  async update(id: string, organizationId: string, input: UpdateUserInput, actor: AuthenticatedUser) {
    const user = await userRepository.findById(id, organizationId);
    if (!user) throw new NotFoundError('User');

    const isSelf = actor.id === id;
    const canUpdateAll = accessControlService.hasPermission(actor, Permissions.USERS_UPDATE);
    const canUpdateOwn = isSelf && accessControlService.hasPermission(actor, Permissions.USERS_UPDATE_OWN);

    if (!canUpdateAll && !canUpdateOwn) {
      throw new AuthorizationError();
    }

    if (!canUpdateAll && (input.departmentId !== undefined || input.teamId !== undefined || input.managerId !== undefined)) {
      throw new AuthorizationError('Cannot update organizational fields on own profile');
    }

    const updated = await userRepository.updateById(id, organizationId, input);
    await auditService.log({
      organizationId,
      actorId: actor.id,
      actorEmail: actor.email,
      action: AuditAction.UPDATE,
      resource: 'users',
      resourceId: id,
    });

    return this.formatUser(updated!);
  }

  async assignRole(id: string, organizationId: string, roleId: string, actor: AuthenticatedUser) {
    if (!accessControlService.hasPermission(actor, Permissions.USERS_ASSIGN_ROLE)) {
      throw new AuthorizationError();
    }

    const user = await userRepository.findById(id, organizationId);
    if (!user) throw new NotFoundError('User');

    const role = await roleRepository.findById(roleId);
    if (!role || role.organizationId?.toString() !== organizationId) {
      throw new ValidationError('Invalid role', [{ field: 'roleId', message: 'Role not found' }]);
    }

    if (user.roleSlug === UserRole.ADMIN && role.slug !== UserRole.ADMIN && user._id.toString() === actor.id) {
      throw new AuthorizationError('Cannot demote yourself from admin');
    }

    const updated = await userRepository.updateById(id, organizationId, {
      roleId: role._id,
      roleSlug: role.slug,
    });

    await roleService.invalidateUserPermissions(organizationId, id);
    await sessionService.revokeAllSessions(id);

    await auditService.log({
      organizationId,
      actorId: actor.id,
      actorEmail: actor.email,
      action: AuditAction.UPDATE,
      resource: 'users',
      resourceId: id,
      metadata: { action: 'assign_role', roleSlug: role.slug },
    });

    return this.formatUser(updated!);
  }

  async setActive(id: string, organizationId: string, isActive: boolean, actor: AuthenticatedUser) {
    if (!accessControlService.hasPermission(actor, Permissions.USERS_DISABLE)) {
      throw new AuthorizationError();
    }

    const user = await userRepository.findById(id, organizationId);
    if (!user) throw new NotFoundError('User');

    if (user._id.toString() === actor.id) {
      throw new AuthorizationError('Cannot disable your own account');
    }

    const updated = await userRepository.updateById(id, organizationId, { isActive });

    if (!isActive) {
      await sessionService.revokeAllSessions(id);
      await roleService.invalidateUserPermissions(organizationId, id);
    }

    await auditService.log({
      organizationId,
      actorId: actor.id,
      actorEmail: actor.email,
      action: AuditAction.UPDATE,
      resource: 'users',
      resourceId: id,
      metadata: { action: isActive ? 'enable' : 'disable' },
    });

    return this.formatUser(updated!);
  }

  async delete(id: string, organizationId: string, actor: AuthenticatedUser) {
    if (!accessControlService.hasPermission(actor, Permissions.USERS_DELETE)) {
      throw new AuthorizationError();
    }

    const user = await userRepository.findById(id, organizationId);
    if (!user) throw new NotFoundError('User');

    if (user._id.toString() === actor.id) {
      throw new AuthorizationError('Cannot delete your own account');
    }

    await userRepository.softDelete(id, organizationId);
    await sessionService.revokeAllSessions(id);
    await roleService.invalidateUserPermissions(organizationId, id);

    await auditService.log({
      organizationId,
      actorId: actor.id,
      actorEmail: actor.email,
      action: AuditAction.DELETE,
      resource: 'users',
      resourceId: id,
    });
  }

  async getProfile(userId: string, organizationId: string, actor: AuthenticatedUser) {
    if (!this.canReadUser(actor, userId)) {
      throw new AuthorizationError();
    }

    const profile = await employeeProfileRepository.findByUserId(userId, organizationId);
    if (!profile) throw new NotFoundError('Employee profile');
    return this.formatProfile(profile);
  }

  async updateProfile(userId: string, organizationId: string, input: UpdateProfileInput, actor: AuthenticatedUser) {
    const isSelf = actor.id === userId;
    if (!isSelf && !accessControlService.hasPermission(actor, Permissions.USERS_UPDATE)) {
      throw new AuthorizationError();
    }

    const user = await userRepository.findById(userId, organizationId);
    if (!user) throw new NotFoundError('User');

    let profile = await employeeProfileRepository.findByUserId(userId, organizationId);
    if (!profile) {
      const employeeId = await employeeProfileRepository.getNextEmployeeId(organizationId);
      profile = await employeeProfileRepository.create({
        organizationId: organizationId as unknown as IEmployeeProfile['organizationId'],
        userId: user._id,
        employeeId,
      });
    }

    const updated = await employeeProfileRepository.updateByUserId(userId, organizationId, {
      ...(input.dateOfJoining ? { dateOfJoining: new Date(input.dateOfJoining) } : {}),
      ...(input.dateOfBirth ? { dateOfBirth: new Date(input.dateOfBirth) } : {}),
      ...(input.gender !== undefined ? { gender: input.gender } : {}),
      ...(input.address ? { address: input.address } : {}),
      ...(input.emergencyContact ? { emergencyContact: input.emergencyContact } : {}),
      ...(input.designation !== undefined ? { designation: input.designation } : {}),
      ...(input.employmentType ? { employmentType: input.employmentType } : {}),
    });

    await auditService.log({
      organizationId,
      actorId: actor.id,
      actorEmail: actor.email,
      action: AuditAction.UPDATE,
      resource: 'employee_profiles',
      resourceId: updated!._id.toString(),
    });

    return this.formatProfile(updated!);
  }

  async updateAvatar(userId: string, organizationId: string, avatarKey: string, actor: AuthenticatedUser) {
    const isSelf = actor.id === userId;
    if (!isSelf && !accessControlService.hasPermission(actor, Permissions.USERS_UPDATE)) {
      throw new AuthorizationError();
    }

    const updated = await userRepository.updateById(userId, organizationId, { avatar: avatarKey });
    if (!updated) throw new NotFoundError('User');
    return this.formatUser(updated);
  }
}

export const userService = new UserService();
