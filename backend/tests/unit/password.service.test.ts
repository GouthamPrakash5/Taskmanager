import { passwordService } from '../../src/modules/auth/application/services/password.service';
import { ValidationError } from '../../src/shared/errors/AppError';

describe('PasswordService', () => {
  it('should hash and compare passwords', async () => {
    const hash = await passwordService.hash('SecurePass1!');
    expect(hash).not.toBe('SecurePass1!');
    expect(await passwordService.compare('SecurePass1!', hash)).toBe(true);
    expect(await passwordService.compare('WrongPass1!', hash)).toBe(false);
  });

  it('should reject weak passwords', async () => {
    await expect(passwordService.hash('weak')).rejects.toThrow(ValidationError);
    await expect(passwordService.hash('NoSpecial1')).rejects.toThrow(ValidationError);
  });
});
