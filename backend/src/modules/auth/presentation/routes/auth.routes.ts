import { Router } from 'express';
import { authController } from '../controllers/auth.controller';
import { validate } from '@shared/middleware/validate.middleware';
import { authenticate } from '@shared/middleware/auth.middleware';
import { authRateLimiter } from '@shared/middleware/rateLimiter.middleware';
import {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  verifyEmailSchema,
  changePasswordSchema,
} from '../../application/validators/auth.validators';

const authRoutes = Router();

authRoutes.post('/register', authRateLimiter, validate(registerSchema), (req, res, next) => {
  authController.register(req, res).catch(next);
});

authRoutes.post('/login', authRateLimiter, validate(loginSchema), (req, res, next) => {
  authController.login(req, res).catch(next);
});

authRoutes.post('/logout', authenticate, (req, res, next) => {
  authController.logout(req, res).catch(next);
});

authRoutes.post('/refresh', (req, res, next) => {
  authController.refresh(req, res).catch(next);
});

authRoutes.post('/forgot-password', authRateLimiter, validate(forgotPasswordSchema), (req, res, next) => {
  authController.forgotPassword(req, res).catch(next);
});

authRoutes.post('/reset-password', authRateLimiter, validate(resetPasswordSchema), (req, res, next) => {
  authController.resetPassword(req, res).catch(next);
});

authRoutes.post('/verify-email', validate(verifyEmailSchema), (req, res, next) => {
  authController.verifyEmail(req, res).catch(next);
});

authRoutes.post('/resend-verification', authenticate, (req, res, next) => {
  authController.resendVerification(req, res).catch(next);
});

authRoutes.post('/change-password', authenticate, validate(changePasswordSchema), (req, res, next) => {
  authController.changePassword(req, res).catch(next);
});

authRoutes.get('/me', authenticate, (req, res, next) => {
  authController.me(req, res).catch(next);
});

authRoutes.get('/sessions', authenticate, (req, res, next) => {
  authController.listSessions(req, res).catch(next);
});

authRoutes.delete('/sessions/:sessionId', authenticate, (req, res, next) => {
  authController.revokeSession(req, res).catch(next);
});

authRoutes.delete('/sessions', authenticate, (req, res, next) => {
  authController.revokeAllSessions(req, res).catch(next);
});

export default authRoutes;
