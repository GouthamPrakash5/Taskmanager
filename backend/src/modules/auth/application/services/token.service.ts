import jwt, { JwtPayload, SignOptions, VerifyOptions } from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { jwtConfig } from '@config/jwt';
import { parseDurationToMs } from '@shared/utils/dateUtils';
import { JwtPayload as AppJwtPayload } from '@shared/types/common.types';
import { AuthenticationError } from '@shared/errors/AppError';
import { IUser } from '@modules/users/infrastructure/models/user.model';
import { IRole } from '@modules/rbac/infrastructure/models/role.model';

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  refreshJti: string;
  accessExpiresIn: number;
  refreshExpiresIn: number;
}

export interface VerifiedToken extends AppJwtPayload {
  jti: string;
}

export class TokenService {
  private accessExpiresMs = parseDurationToMs(jwtConfig.accessExpiresIn);
  private refreshExpiresMs = parseDurationToMs(jwtConfig.refreshExpiresIn);

  generateTokenPair(user: IUser, permissions: string[]): TokenPair {
    const refreshJti = uuidv4();

    const accessPayload: AppJwtPayload = {
      sub: user._id.toString(),
      email: user.email,
      organizationId: user.organizationId.toString(),
      roleSlug: user.roleSlug,
      permissions,
      type: 'access',
    };

    const refreshPayload: Omit<AppJwtPayload, 'jti'> & { type: 'refresh' } = {
      sub: user._id.toString(),
      email: user.email,
      organizationId: user.organizationId.toString(),
      roleSlug: user.roleSlug,
      permissions,
      type: 'refresh',
    };

    const accessToken = jwt.sign(accessPayload, jwtConfig.accessSecret, {
      expiresIn: jwtConfig.accessExpiresIn,
      issuer: jwtConfig.issuer,
      audience: jwtConfig.audience,
    } as SignOptions);

    const refreshToken = jwt.sign(refreshPayload, jwtConfig.refreshSecret, {
      expiresIn: jwtConfig.refreshExpiresIn,
      issuer: jwtConfig.issuer,
      audience: jwtConfig.audience,
      jwtid: refreshJti,
    } as SignOptions);

    return {
      accessToken,
      refreshToken,
      refreshJti,
      accessExpiresIn: Math.floor(this.accessExpiresMs / 1000),
      refreshExpiresIn: Math.floor(this.refreshExpiresMs / 1000),
    };
  }

  verifyAccessToken(token: string): VerifiedToken {
    try {
      const decoded = jwt.verify(token, jwtConfig.accessSecret, {
        issuer: jwtConfig.issuer,
        audience: jwtConfig.audience,
      } as VerifyOptions) as JwtPayload & AppJwtPayload;

      if (decoded.type !== 'access') {
        throw new AuthenticationError('Invalid token type');
      }

      return {
        sub: decoded.sub!,
        email: decoded.email,
        organizationId: decoded.organizationId,
        roleSlug: decoded.roleSlug,
        permissions: decoded.permissions ?? [],
        type: 'access',
        jti: decoded.jti ?? '',
      };
    } catch (error) {
      if (error instanceof AuthenticationError) throw error;
      throw new AuthenticationError('Invalid or expired access token');
    }
  }

  verifyRefreshToken(token: string): VerifiedToken {
    try {
      const decoded = jwt.verify(token, jwtConfig.refreshSecret, {
        issuer: jwtConfig.issuer,
        audience: jwtConfig.audience,
      } as VerifyOptions) as JwtPayload & AppJwtPayload;

      if (decoded.type !== 'refresh') {
        throw new AuthenticationError('Invalid token type');
      }

      return {
        sub: decoded.sub!,
        email: decoded.email,
        organizationId: decoded.organizationId,
        roleSlug: decoded.roleSlug,
        permissions: decoded.permissions ?? [],
        type: 'refresh',
        jti: decoded.jti ?? (decoded as JwtPayload).jti ?? '',
      };
    } catch (error) {
      if (error instanceof AuthenticationError) throw error;
      throw new AuthenticationError('Invalid or expired refresh token');
    }
  }

  getPermissionsFromRole(role: IRole | null): string[] {
    return role?.permissions ?? [];
  }
}

export const tokenService = new TokenService();
