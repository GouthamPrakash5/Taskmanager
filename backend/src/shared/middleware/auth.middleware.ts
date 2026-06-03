import { Request, Response, NextFunction } from 'express';
import { tokenService } from '@modules/auth/application/services/token.service';
import { userRepository } from '@modules/users/infrastructure/repositories/user.repository';
import { roleService } from '@modules/rbac/application/services/role.service';
import { accessControlService } from '@modules/rbac/application/services/accessControl.service';
import { AuthenticationError, AuthorizationError } from '@shared/errors/AppError';
import { AuthenticatedUser } from '@shared/types/common.types';

import { IUser } from '@modules/users/infrastructure/models/user.model';
import { IRole } from '@modules/rbac/infrastructure/models/role.model';
import { permissionCacheService } from '@modules/rbac/application/services/permissionCache.service';

function extractRoleId(user: IUser): string {
  const role = user.roleId as unknown as IRole;
  if (role && typeof role === 'object' && '_id' in role) {
    return role._id.toString();
  }
  return user.roleId.toString();
}

function extractPermissions(user: IUser): string[] | null {
  const role = user.roleId as unknown as IRole;
  if (role && typeof role === 'object' && Array.isArray(role.permissions)) {
    return role.permissions;
  }
  return null;
}

async function loadAuthenticatedUser(userId: string): Promise<AuthenticatedUser | null> {
  const user = await userRepository.findById(userId);
  if (!user || !user.isActive) {
    return null;
  }

  const organizationId = user.organizationId.toString();
  const cached = await permissionCacheService.get(organizationId, userId);
  const populatedPermissions = extractPermissions(user);

  let permissions = cached ?? populatedPermissions;

  if (!permissions) {
    permissions = await roleService.getUserPermissions(userId, organizationId, extractRoleId(user));
  } else {
    await permissionCacheService.set(organizationId, userId, permissions);
  }

  return {
    id: userId,
    email: user.email,
    organizationId,
    roleSlug: user.roleSlug,
    permissions,
    firstName: user.firstName,
    lastName: user.lastName,
  };
}

export async function authenticate(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader?.startsWith('Bearer ')) {
      throw new AuthenticationError('Access token required');
    }

    const token = authHeader.slice(7);
    const decoded = tokenService.verifyAccessToken(token);

    const user = await loadAuthenticatedUser(decoded.sub);
    if (!user) {
      throw new AuthenticationError('User not found or inactive');
    }

    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
}

export async function optionalAuthenticate(req: Request, _res: Response, next: NextFunction): Promise<void> {
  const authHeader = req.headers.authorization;

  if (!authHeader?.startsWith('Bearer ')) {
    next();
    return;
  }

  await authenticate(req, _res, next);
}

export function requirePermission(permission: string) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AuthenticationError());
      return;
    }

    if (!accessControlService.hasPermission(req.user, permission)) {
      next(new AuthorizationError(`Missing permission: ${permission}`));
      return;
    }

    next();
  };
}

export function requireAnyPermission(permissions: string[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AuthenticationError());
      return;
    }

    if (!accessControlService.hasAnyPermission(req.user, permissions)) {
      next(new AuthorizationError('Insufficient permissions'));
      return;
    }

    next();
  };
}

export function requireAllPermissions(permissions: string[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AuthenticationError());
      return;
    }

    if (!accessControlService.hasAllPermissions(req.user, permissions)) {
      next(new AuthorizationError('Insufficient permissions'));
      return;
    }

    next();
  };
}
