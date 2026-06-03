import { Request } from 'express';
import { auditLogRepository, CreateAuditLogInput } from '@modules/audit/infrastructure/repositories/auditLog.repository';
import { logger } from '@infrastructure/logger/winston.logger';

export class AuditService {
  async log(input: CreateAuditLogInput): Promise<void> {
    try {
      await auditLogRepository.create(input);
    } catch (error) {
      logger.error('Failed to write audit log', {
        action: input.action,
        resource: input.resource,
        error: (error as Error).message,
      });
    }
  }

  async logFromRequest(
    req: Request,
    input: Omit<CreateAuditLogInput, 'ipAddress' | 'userAgent' | 'requestId' | 'actorId' | 'actorEmail'>,
  ): Promise<void> {
    await this.log({
      ...input,
      actorId: req.user?.id ?? null,
      actorEmail: req.user?.email ?? 'anonymous',
      ipAddress: req.ip ?? '',
      userAgent: req.headers['user-agent'] ?? '',
      requestId: req.requestId ?? '',
    });
  }
}

export const auditService = new AuditService();
