import { tokenService } from '../../src/modules/auth/application/services/token.service';
import { Types } from 'mongoose';
import { IUser } from '../../src/modules/users/infrastructure/models/user.model';

const mockUser = {
  _id: new Types.ObjectId(),
  email: 'test@example.com',
  organizationId: new Types.ObjectId(),
  roleSlug: 'admin',
} as IUser;

describe('TokenService', () => {
  it('should generate and verify access token', () => {
    const permissions = ['users:read', 'tasks:create'];
    const tokens = tokenService.generateTokenPair(mockUser, permissions);

    expect(tokens.accessToken).toBeDefined();
    expect(tokens.refreshToken).toBeDefined();
    expect(tokens.refreshJti).toBeDefined();

    const decoded = tokenService.verifyAccessToken(tokens.accessToken);
    expect(decoded.sub).toBe(mockUser._id.toString());
    expect(decoded.email).toBe(mockUser.email);
    expect(decoded.permissions).toEqual(permissions);
    expect(decoded.type).toBe('access');
  });

  it('should generate and verify refresh token', () => {
    const tokens = tokenService.generateTokenPair(mockUser, ['users:read']);
    const decoded = tokenService.verifyRefreshToken(tokens.refreshToken);

    expect(decoded.sub).toBe(mockUser._id.toString());
    expect(decoded.type).toBe('refresh');
    expect(decoded.jti).toBe(tokens.refreshJti);
  });

  it('should reject invalid access token', () => {
    expect(() => tokenService.verifyAccessToken('invalid.token.here')).toThrow();
  });
});
