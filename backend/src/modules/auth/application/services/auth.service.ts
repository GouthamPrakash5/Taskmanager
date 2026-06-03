import crypto from 'crypto';
import { v4 as uuidv4 } from 'uuid';
import { IUser } from '@modules/users/infrastructure/models/user.model';
import { IRole } from '@modules/rbac/infrastructure/models/role.model';
import { userRepository } from '@modules/users/infrastructure/repositories/user.repository';
import { organizationRepository, hashToken } from '@modules/organization/infrastructure/repositories/organization.repository';
import { roleSeederService } from '@modules/rbac/application/services/roleSeeder.service';
import { passwordService } from './password.service';
import { tokenService, TokenPair } from './token.service';
import { sessionService } from './session.service';
import { auditService } from '@modules/audit/application/services/audit.service';
import { mailerService } from '@infrastructure/email/mailer.service';
import { generateSlug } from '@shared/utils/slugify';
import { UserRole } from '@shared/constants/enums';
import {
  AuthenticationError,
  ConflictError,
  NotFoundError,
  ValidationError,
} from '@shared/errors/AppError';
import { AuditAction } from '@shared/constants/enums';
import { Request } from 'express';

export interface AuthContext {
  ipAddress: string;
  userAgent: string;
  deviceId: string;
  requestId?: string;
}

export interface RegisterInput {
  organizationName: string;
  firstName: string;
  lastName: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
  organizationSlug?: string;
  deviceId?: string;
}

export interface AuthResult {
  user: Record<string, unknown>;
  organization: Record<string, unknown>;
  tokens: TokenPair;
}

export class AuthService {
  private formatUser(user: IUser, permissions: string[]) {
    return {
      id: user._id.toString(),
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      fullName: user.fullName,
      roleSlug: user.roleSlug,
      organizationId: user.organizationId.toString(),
      emailVerified: user.emailVerified,
      permissions,
      avatar: user.avatar,
      preferences: user.preferences,
    };
  }

  private formatOrganization(org: { _id: { toString(): string }; name: string; slug: string; plan: string }) {
    return {
      id: org._id.toString(),
      name: org.name,
      slug: org.slug,
      plan: org.plan,
    };
  }

  private getPermissions(user: IUser): string[] {
    const role = user.roleId as unknown as IRole;
    if (role && typeof role === 'object' && 'permissions' in role) {
      return role.permissions;
    }
    return [];
  }

  private generateSecureToken(): string {
    return crypto.randomBytes(32).toString('hex');
  }

  async register(input: RegisterInput, context: AuthContext): Promise<AuthResult> {
    const email = input.email.toLowerCase();

    let slug = generateSlug(input.organizationName);
    let slugSuffix = 0;
    while (await organizationRepository.existsBySlug(slug)) {
      slugSuffix += 1;
      slug = generateSlug(input.organizationName, String(slugSuffix));
    }

    const passwordHash = await passwordService.hash(input.password);

    const organization = await organizationRepository.create({
      name: input.organizationName,
      slug,
    });

    await roleSeederService.seedOrganizationRoles(organization._id.toString());
    const adminRole = await roleSeederService.getAdminRole(organization._id.toString());

    const verificationToken = this.generateSecureToken();
    const verificationTokenHash = hashToken(verificationToken);

    const user = await userRepository.create({
      organizationId: organization._id,
      email,
      passwordHash,
      firstName: input.firstName,
      lastName: input.lastName,
      roleId: adminRole._id,
      roleSlug: UserRole.ADMIN,
      emailVerificationToken: verificationTokenHash,
      emailVerificationExpires: new Date(Date.now() + 24 * 60 * 60 * 1000),
    });

    await mailerService.sendVerificationEmail(email, verificationToken, input.firstName);

    const permissions = adminRole.permissions;
    const tokens = tokenService.generateTokenPair(user, permissions);

    await sessionService.storeRefreshToken(
      tokens.refreshJti,
      user._id.toString(),
      organization._id.toString(),
      context.deviceId,
      context.userAgent,
      context.ipAddress,
    );

    await auditService.log({
      organizationId: organization._id.toString(),
      actorId: user._id.toString(),
      actorEmail: email,
      action: AuditAction.CREATE,
      resource: 'auth',
      resourceId: user._id.toString(),
      ipAddress: context.ipAddress,
      userAgent: context.userAgent,
      requestId: context.requestId,
      metadata: { event: 'register' },
    });

    return {
      user: this.formatUser(user, permissions),
      organization: this.formatOrganization(organization),
      tokens,
    };
  }

  async login(input: LoginInput, context: AuthContext): Promise<AuthResult> {
    const user = await this.resolveUserForLogin(input.email, input.organizationSlug);

    if (!user.isActive) {
      throw new AuthenticationError('Account is disabled');
    }

    const isValidPassword = await passwordService.compare(input.password, user.passwordHash);
    if (!isValidPassword) {
      throw new AuthenticationError('Invalid email or password');
    }

    const permissions = this.getPermissions(user);
    const tokens = tokenService.generateTokenPair(user, permissions);

    await sessionService.storeRefreshToken(
      tokens.refreshJti,
      user._id.toString(),
      user.organizationId.toString(),
      context.deviceId,
      context.userAgent,
      context.ipAddress,
    );

    await userRepository.updateById(user._id.toString(), user.organizationId.toString(), {
      lastLoginAt: new Date(),
      lastLoginIp: context.ipAddress,
    });

    const organization = await organizationRepository.findById(user.organizationId.toString());
    if (!organization) {
      throw new NotFoundError('Organization');
    }

    await auditService.log({
      organizationId: user.organizationId.toString(),
      actorId: user._id.toString(),
      actorEmail: user.email,
      action: AuditAction.LOGIN,
      resource: 'auth',
      resourceId: user._id.toString(),
      ipAddress: context.ipAddress,
      userAgent: context.userAgent,
      requestId: context.requestId,
    });

    return {
      user: this.formatUser(user, permissions),
      organization: this.formatOrganization(organization),
      tokens,
    };
  }

  private async resolveUserForLogin(email: string, organizationSlug?: string): Promise<IUser> {
    const normalizedEmail = email.toLowerCase();

    if (organizationSlug) {
      const org = await organizationRepository.findBySlug(organizationSlug);
      if (!org) {
        throw new AuthenticationError('Invalid email or password');
      }

      const user = await userRepository.findByEmail(org._id.toString(), normalizedEmail, true);
      if (!user) {
        throw new AuthenticationError('Invalid email or password');
      }
      return user;
    }

    const { UserModel } = await import('@modules/users/infrastructure/models/user.model');
    const users = await UserModel.find({ email: normalizedEmail, isActive: true })
      .select('+passwordHash')
      .populate('roleId');

    if (users.length === 0) {
      throw new AuthenticationError('Invalid email or password');
    }

    if (users.length > 1) {
      throw new ValidationError('Multiple accounts found. Please provide organizationSlug.', [
        { field: 'organizationSlug', message: 'Required when email exists in multiple organizations' },
      ]);
    }

    return users[0];
  }

  async refresh(refreshToken: string, context: AuthContext): Promise<TokenPair & { user: Record<string, unknown> }> {
    const decoded = tokenService.verifyRefreshToken(refreshToken);

    const isValid = await sessionService.isRefreshTokenValid(decoded.jti);
    if (!isValid) {
      throw new AuthenticationError('Refresh token has been revoked');
    }

    const user = await userRepository.findById(decoded.sub);
    if (!user || !user.isActive) {
      throw new AuthenticationError('User not found or inactive');
    }

    await sessionService.revokeRefreshToken(decoded.jti, decoded.sub);

    const permissions = this.getPermissions(user);
    const tokens = tokenService.generateTokenPair(user, permissions);

    await sessionService.storeRefreshToken(
      tokens.refreshJti,
      user._id.toString(),
      user.organizationId.toString(),
      context.deviceId,
      context.userAgent,
      context.ipAddress,
    );

    return {
      ...tokens,
      user: this.formatUser(user, permissions),
    };
  }

  async logout(refreshToken: string | undefined, userId: string, context: AuthContext): Promise<void> {
    if (refreshToken) {
      try {
        const decoded = tokenService.verifyRefreshToken(refreshToken);
        await sessionService.revokeRefreshToken(decoded.jti, decoded.sub);
      } catch {
        // Token may already be invalid — still log logout
      }
    }

    const user = await userRepository.findById(userId);
    if (user) {
      await auditService.log({
        organizationId: user.organizationId.toString(),
        actorId: userId,
        actorEmail: user.email,
        action: AuditAction.LOGOUT,
        resource: 'auth',
        resourceId: userId,
        ipAddress: context.ipAddress,
        userAgent: context.userAgent,
        requestId: context.requestId,
      });
    }
  }

  async logoutAll(userId: string, context: AuthContext): Promise<void> {
    await sessionService.revokeAllSessions(userId);

    const user = await userRepository.findById(userId);
    if (user) {
      await auditService.log({
        organizationId: user.organizationId.toString(),
        actorId: userId,
        actorEmail: user.email,
        action: AuditAction.LOGOUT,
        resource: 'auth',
        resourceId: userId,
        ipAddress: context.ipAddress,
        userAgent: context.userAgent,
        requestId: context.requestId,
        metadata: { event: 'logout_all' },
      });
    }
  }

  async forgotPassword(email: string, organizationSlug?: string): Promise<void> {
    let user: IUser | null = null;

    if (organizationSlug) {
      const org = await organizationRepository.findBySlug(organizationSlug);
      if (org) {
        user = await userRepository.findByEmail(org._id.toString(), email);
      }
    } else {
      const { UserModel } = await import('@modules/users/infrastructure/models/user.model');
      const users = await UserModel.find({ email: email.toLowerCase(), isActive: true });
      if (users.length === 1) {
        user = users[0];
      }
    }

    if (!user) {
      return;
    }

    const resetToken = this.generateSecureToken();
    const resetTokenHash = hashToken(resetToken);

    await userRepository.updateById(user._id.toString(), user.organizationId.toString(), {
      passwordResetToken: resetTokenHash,
      passwordResetExpires: new Date(Date.now() + 60 * 60 * 1000),
    });

    await mailerService.sendPasswordResetEmail(user.email, resetToken, user.firstName);
  }

  async resetPassword(token: string, newPassword: string, context: AuthContext): Promise<void> {
    const tokenHash = hashToken(token);
    const user = await userRepository.findByResetToken(tokenHash);

    if (!user) {
      throw new ValidationError('Invalid or expired reset token', [
        { field: 'token', message: 'Reset token is invalid or has expired' },
      ]);
    }

    const passwordHash = await passwordService.hash(newPassword);

    await userRepository.updateById(user._id.toString(), user.organizationId.toString(), {
      passwordHash,
      passwordResetToken: null,
      passwordResetExpires: null,
    });

    await sessionService.revokeAllSessions(user._id.toString());

    await auditService.log({
      organizationId: user.organizationId.toString(),
      actorId: user._id.toString(),
      actorEmail: user.email,
      action: AuditAction.UPDATE,
      resource: 'auth',
      resourceId: user._id.toString(),
      ipAddress: context.ipAddress,
      userAgent: context.userAgent,
      requestId: context.requestId,
      metadata: { event: 'password_reset' },
    });
  }

  async verifyEmail(token: string): Promise<void> {
    const tokenHash = hashToken(token);
    const user = await userRepository.findByVerificationToken(tokenHash);

    if (!user) {
      throw new ValidationError('Invalid or expired verification token', [
        { field: 'token', message: 'Verification token is invalid or has expired' },
      ]);
    }

    await userRepository.updateById(user._id.toString(), user.organizationId.toString(), {
      emailVerified: true,
      emailVerificationToken: null,
      emailVerificationExpires: null,
    });
  }

  async resendVerification(userId: string): Promise<void> {
    const user = await userRepository.findById(userId);
    if (!user) {
      throw new NotFoundError('User');
    }

    if (user.emailVerified) {
      throw new ConflictError('Email is already verified');
    }

    const verificationToken = this.generateSecureToken();
    const verificationTokenHash = hashToken(verificationToken);

    await userRepository.updateById(userId, user.organizationId.toString(), {
      emailVerificationToken: verificationTokenHash,
      emailVerificationExpires: new Date(Date.now() + 24 * 60 * 60 * 1000),
    });

    await mailerService.sendVerificationEmail(user.email, verificationToken, user.firstName);
  }

  async changePassword(userId: string, currentPassword: string, newPassword: string, context: AuthContext): Promise<void> {
    const user = await userRepository.findById(userId, undefined, true);
    if (!user) {
      throw new NotFoundError('User');
    }

    const isValid = await passwordService.compare(currentPassword, user.passwordHash);
    if (!isValid) {
      throw new AuthenticationError('Current password is incorrect');
    }

    const passwordHash = await passwordService.hash(newPassword);

    await userRepository.updateById(userId, user.organizationId.toString(), { passwordHash });
    await sessionService.revokeAllSessions(userId);

    await auditService.log({
      organizationId: user.organizationId.toString(),
      actorId: userId,
      actorEmail: user.email,
      action: AuditAction.UPDATE,
      resource: 'auth',
      resourceId: userId,
      ipAddress: context.ipAddress,
      userAgent: context.userAgent,
      requestId: context.requestId,
      metadata: { event: 'change_password' },
    });
  }

  async getMe(userId: string) {
    const user = await userRepository.findById(userId);
    if (!user) {
      throw new NotFoundError('User');
    }

    const organization = await organizationRepository.findById(user.organizationId.toString());
    const permissions = this.getPermissions(user);

    return {
      user: this.formatUser(user, permissions),
      organization: organization ? this.formatOrganization(organization) : null,
    };
  }

  async listSessions(userId: string) {
    return sessionService.listSessions(userId);
  }

  async revokeSession(userId: string, sessionId: string, context: AuthContext): Promise<void> {
    const sessions = await sessionService.listSessions(userId);
    const session = sessions.find((s) => s.sessionId === sessionId);

    if (!session) {
      throw new NotFoundError('Session');
    }

    await sessionService.revokeRefreshToken(sessionId, userId);

    await auditService.log({
      organizationId: session.organizationId,
      actorId: userId,
      action: AuditAction.DELETE,
      resource: 'auth_sessions',
      resourceId: sessionId,
      ipAddress: context.ipAddress,
      userAgent: context.userAgent,
      requestId: context.requestId,
    });
  }

  buildAuthContext(req: Request, deviceId?: string): AuthContext {
    return {
      ipAddress: req.ip ?? '',
      userAgent: req.headers['user-agent'] ?? '',
      deviceId: deviceId ?? uuidv4(),
      requestId: req.requestId,
    };
  }
}

export const authService = new AuthService();
