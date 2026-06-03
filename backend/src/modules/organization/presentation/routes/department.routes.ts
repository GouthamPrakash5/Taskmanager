import { Router } from 'express';
import { departmentController } from '../controllers/department.controller';
import { authenticate, requirePermission } from '@shared/middleware/auth.middleware';
import { validate, validateMultiple } from '@shared/middleware/validate.middleware';
import {
  createDepartmentSchema,
  updateDepartmentSchema,
  idParamSchema,
} from '@modules/users/application/validators/user.validators';
import { Permissions } from '@shared/constants/permissions';

const departmentRoutes = Router();

departmentRoutes.use(authenticate);

departmentRoutes.get('/', requirePermission(Permissions.TEAMS_READ), (req, res, next) => {
  departmentController.list(req, res).catch(next);
});

departmentRoutes.get('/:id', requirePermission(Permissions.TEAMS_READ), validate(idParamSchema, 'params'), (req, res, next) => {
  departmentController.getById(req, res).catch(next);
});

departmentRoutes.post('/', requirePermission(Permissions.DEPARTMENTS_MANAGE), validate(createDepartmentSchema), (req, res, next) => {
  departmentController.create(req, res).catch(next);
});

departmentRoutes.put(
  '/:id',
  requirePermission(Permissions.DEPARTMENTS_MANAGE),
  validateMultiple({ params: idParamSchema, body: updateDepartmentSchema }),
  (req, res, next) => {
    departmentController.update(req, res).catch(next);
  },
);

departmentRoutes.delete('/:id', requirePermission(Permissions.DEPARTMENTS_MANAGE), validate(idParamSchema, 'params'), (req, res, next) => {
  departmentController.delete(req, res).catch(next);
});

export default departmentRoutes;
