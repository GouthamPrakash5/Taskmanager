import { Response, Request } from 'express';
import { isProduction } from '@config/index';
import { authService } from '../../application/services/auth.service';
import { sendSuccess, sendNoContent } from '@shared/utils/apiResponse';
import {
  RegisterInput,
  LoginInput,
  ForgotPasswordInput,
  ResetPasswordInput,
  VerifyEmailInput,
  ChangePasswordInput,
} from '../../application/validators/auth.validators';

const REFRESH_COOKIE = 'refreshToken';
const REFRESH_COOKIE_PATH = '/api/v1/auth';

function setRefreshCookie(res: Response, token: string, maxAgeSeconds: number): void {
  res.cookie(REFRESH_COOKIE, token, {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'strict',
    maxAge: maxAgeSeconds * 1000,
    path: REFRESH_COOKIE_PATH,
  });
}

function clearRefreshCookie(res: Response): void {
  res.clearCookie(REFRESH_COOKIE, { path: REFRESH_COOKIE_PATH });
}

export class AuthController {
  async register(req: Request, res: Response): Promise<Response> {
    const input = req.body as RegisterInput;
    const context = authService.buildAuthContext(req);

    const result = await authService.register(input, context);

    setRefreshCookie(res, result.tokens.refreshToken, result.tokens.refreshExpiresIn);

    return sendSuccess(
      res,
      {
        user: result.user,
        organization: result.organization,
        accessToken: result.tokens.accessToken,
        expiresIn: result.tokens.accessExpiresIn,
      },
      { statusCode: 201, message: 'Registration successful' },
    );
  }

  async login(req: Request, res: Response): Promise<Response> {
    const input = req.body as LoginInput;
    const context = authService.buildAuthContext(req, input.deviceId);

    const result = await authService.login(input, context);

    setRefreshCookie(res, result.tokens.refreshToken, result.tokens.refreshExpiresIn);

    return sendSuccess(res, {
      user: result.user,
      organization: result.organization,
      accessToken: result.tokens.accessToken,
      expiresIn: result.tokens.accessExpiresIn,
    });
  }

  async logout(req: Request, res: Response): Promise<Response> {
    const refreshToken = req.cookies?.[REFRESH_COOKIE] as string | undefined;
    const context = authService.buildAuthContext(req);

    await authService.logout(refreshToken, req.user!.id, context);
    clearRefreshCookie(res);

    return sendSuccess(res, null, { message: 'Logged out successfully' });
  }

  async refresh(req: Request, res: Response): Promise<Response> {
    const refreshToken = (req.cookies?.[REFRESH_COOKIE] ?? req.body?.refreshToken) as string;

    if (!refreshToken) {
      return res.status(401).json({
        success: false,
        error: { code: 'AUTHENTICATION_ERROR', message: 'Refresh token required' },
      });
    }

    const context = authService.buildAuthContext(req);
    const result = await authService.refresh(refreshToken, context);

    setRefreshCookie(res, result.refreshToken, result.refreshExpiresIn);

    return sendSuccess(res, {
      accessToken: result.accessToken,
      expiresIn: result.accessExpiresIn,
      user: result.user,
    });
  }

  async forgotPassword(req: Request, res: Response): Promise<Response> {
    const { email, organizationSlug } = req.body as ForgotPasswordInput;

    await authService.forgotPassword(email, organizationSlug);

    return sendSuccess(res, null, {
      message: 'If an account exists with that email, a reset link has been sent',
    });
  }

  async resetPassword(req: Request, res: Response): Promise<Response> {
    const { token, password } = req.body as ResetPasswordInput;
    const context = authService.buildAuthContext(req);

    await authService.resetPassword(token, password, context);

    return sendSuccess(res, null, { message: 'Password reset successful' });
  }

  async verifyEmail(req: Request, res: Response): Promise<Response> {
    const { token } = req.body as VerifyEmailInput;

    await authService.verifyEmail(token);

    return sendSuccess(res, null, { message: 'Email verified successfully' });
  }

  async resendVerification(req: Request, res: Response): Promise<Response> {
    await authService.resendVerification(req.user!.id);

    return sendSuccess(res, null, { message: 'Verification email sent' });
  }

  async changePassword(req: Request, res: Response): Promise<Response> {
    const { currentPassword, newPassword } = req.body as ChangePasswordInput;
    const context = authService.buildAuthContext(req);

    await authService.changePassword(req.user!.id, currentPassword, newPassword, context);
    clearRefreshCookie(res);

    return sendSuccess(res, null, { message: 'Password changed successfully. Please log in again.' });
  }

  async me(req: Request, res: Response): Promise<Response> {
    const result = await authService.getMe(req.user!.id);
    return sendSuccess(res, result);
  }

  async listSessions(req: Request, res: Response): Promise<Response> {
    const sessions = await authService.listSessions(req.user!.id);
    return sendSuccess(res, sessions);
  }

  async revokeSession(req: Request, res: Response): Promise<Response> {
    const context = authService.buildAuthContext(req);
    const sessionId = String(req.params.sessionId);
    await authService.revokeSession(req.user!.id, sessionId, context);
    return sendNoContent(res);
  }

  async revokeAllSessions(req: Request, res: Response): Promise<Response> {
    const context = authService.buildAuthContext(req);
    await authService.logoutAll(req.user!.id, context);
    clearRefreshCookie(res);
    return sendSuccess(res, null, { message: 'All sessions revoked' });
  }
}

export const authController = new AuthController();
