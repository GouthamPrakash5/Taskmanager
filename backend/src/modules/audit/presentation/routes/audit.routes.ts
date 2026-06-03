import { Router } from 'express';
import { auditController } from '../controllers/audit.controller';
import { authenticate, requirePermission } from '@shared/middleware/auth.middleware';
import { validate } from '@shared/middleware/validate.middleware';
import { Permissions } from '@shared/constants/permissions';
import { z } from 'zod';

const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/);

const auditIdParam = z.object({ id: objectId });
const resourceParam = z.object({ type: z.string().min(1), id: objectId });

const auditRoutes = Router();

auditRoutes.use(authenticate);
auditRoutes.use(requirePermission(Permissions.AUDIT_READ));

auditRoutes.get('/', (req, res, next) => {
  auditController.list(req, res).catch(next);
});

auditRoutes.get('/resource/:type/:id', validate(resourceParam, 'params'), (req, res, next) => {
  auditController.listByResource(req, res).catch(next);
});

auditRoutes.get('/:id', validate(auditIdParam, 'params'), (req, res, next) => {
  auditController.getById(req, res).catch(next);
});

export default auditRoutes;
