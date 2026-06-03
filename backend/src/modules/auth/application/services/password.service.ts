import bcrypt from 'bcryptjs';
import { ValidationError } from '@shared/errors/AppError';

const SALT_ROUNDS = 12;

const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#^()[\]{}\-_=+|\\:;"'<>,./`~]).{8,}$/;

export class PasswordService {
  validateStrength(password: string): void {
    if (!PASSWORD_REGEX.test(password)) {
      throw new ValidationError(
        'Password must be at least 8 characters with uppercase, lowercase, number, and special character',
        [{ field: 'password', message: 'Password does not meet complexity requirements' }],
      );
    }
  }

  async hash(password: string): Promise<string> {
    this.validateStrength(password);
    return bcrypt.hash(password, SALT_ROUNDS);
  }

  async hashWithoutValidation(password: string): Promise<string> {
    return bcrypt.hash(password, SALT_ROUNDS);
  }

  async compare(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }
}

export const passwordService = new PasswordService();
