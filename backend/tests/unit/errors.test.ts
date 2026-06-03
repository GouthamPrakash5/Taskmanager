import {
  AppError,
  ValidationError,
  NotFoundError,
  AuthenticationError,
  AuthorizationError,
  ConflictError,
} from '../../src/shared/errors/AppError';
import { ErrorCodes } from '../../src/shared/constants/errorCodes';

describe('App Errors', () => {
  it('should create AppError with defaults', () => {
    const error = new AppError('Something went wrong');
    expect(error.message).toBe('Something went wrong');
    expect(error.statusCode).toBe(500);
    expect(error.code).toBe(ErrorCodes.INTERNAL_ERROR);
    expect(error.isOperational).toBe(true);
  });

  it('should create ValidationError', () => {
    const details = [{ field: 'email', message: 'Invalid email' }];
    const error = new ValidationError('Validation failed', details);
    expect(error.statusCode).toBe(400);
    expect(error.code).toBe(ErrorCodes.VALIDATION_ERROR);
    expect(error.details).toEqual(details);
  });

  it('should create NotFoundError', () => {
    const error = new NotFoundError('User');
    expect(error.statusCode).toBe(404);
    expect(error.message).toBe('User not found');
  });

  it('should create AuthenticationError', () => {
    const error = new AuthenticationError();
    expect(error.statusCode).toBe(401);
    expect(error.code).toBe(ErrorCodes.AUTHENTICATION_ERROR);
  });

  it('should create AuthorizationError', () => {
    const error = new AuthorizationError();
    expect(error.statusCode).toBe(403);
  });

  it('should create ConflictError', () => {
    const error = new ConflictError('Email already exists');
    expect(error.statusCode).toBe(409);
    expect(error.code).toBe(ErrorCodes.CONFLICT);
  });
});
