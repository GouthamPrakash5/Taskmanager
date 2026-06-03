import { Router } from 'express';
import { roleController } from '../controllers/role.controller';
import { permissionController } from '../controllers/permission.controller';
import { authenticate, requirePermission } from '@shared/middleware/auth.middleware';
import { validate, validateMultiple } from '@shared/middleware/validate.middleware';
import {
  createRoleSchema,
  updateRoleSchema,
  roleIdParamSchema,
} from '../../application/validators/rbac.validators';
import { Permissions } from '@shared/constants/permissions';

const rbacRoutes = Router();

rbacRoutes.use(authenticate);

rbacRoutes.get('/permissions', requirePermission(Permissions.USERS_READ), (req, res, next) => {
  permissionController.list(req, res).catch(next);
});

rbacRoutes.get('/roles', requirePermission(Permissions.USERS_READ), (req, res, next) => {
  roleController.list(req, res).catch(next);
});

rbacRoutes.get(
  '/roles/:id',
  requirePermission(Permissions.USERS_READ),
  validate(roleIdParamSchema, 'params'),
  (req, res, next) => {
    roleController.getById(req, res).catch(next);
  },
);

rbacRoutes.post(
  '/roles',
  requirePermission(Permissions.USERS_ASSIGN_ROLE),
  validate(createRoleSchema),
  (req, res, next) => {
    roleController.create(req, res).catch(next);
  },
);

rbacRoutes.put(
  '/roles/:id',
  requirePermission(Permissions.USERS_ASSIGN_ROLE),
  validateMultiple({ params: roleIdParamSchema, body: updateRoleSchema }),
  (req, res, next) => {
    roleController.update(req, res).catch(next);
  },
);

rbacRoutes.delete(
  '/roles/:id',
  requirePermission(Permissions.USERS_ASSIGN_ROLE),
  validate(roleIdParamSchema, 'params'),
  (req, res, next) => {
    roleController.delete(req, res).catch(next);
  },
);

export default rbacRoutes;
