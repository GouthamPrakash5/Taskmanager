import { Request, Response, NextFunction } from 'express';

export interface AuditContext {
  action: string;
  resource: string;
  resourceId?: string;
}

declare global {
  namespace Express {
    interface Request {
      auditContext?: AuditContext;
    }
  }
}

export function auditMiddleware(req: Request, _res: Response, next: NextFunction): void {
  req.auditContext = {
    action: req.method,
    resource: req.baseUrl + req.path,
  };
  next();
}

export function setAuditContext(action: string, resource: string, resourceId?: string) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    req.auditContext = { action, resource, resourceId };
    next();
  };
}
