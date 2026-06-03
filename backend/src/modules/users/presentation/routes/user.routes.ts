import { Router } from 'express';
import { userController } from '../controllers/user.controller';
import { authenticate, requirePermission, requireAnyPermission } from '@shared/middleware/auth.middleware';
import { validate, validateMultiple } from '@shared/middleware/validate.middleware';
import {
  createUserSchema,
  updateUserSchema,
  assignRoleSchema,
  disableUserSchema,
  updateProfileSchema,
  idParamSchema,
} from '../../application/validators/user.validators';
import { Permissions } from '@shared/constants/permissions';
import { z } from 'zod';

const userRoutes = Router();

userRoutes.use(authenticate);

userRoutes.get('/', requireAnyPermission([Permissions.USERS_READ, Permissions.USERS_READ_OWN]), (req, res, next) => {
  userController.list(req, res).catch(next);
});

userRoutes.get(
  '/:id',
  requireAnyPermission([Permissions.USERS_READ, Permissions.USERS_READ_OWN]),
  validate(idParamSchema, 'params'),
  (req, res, next) => {
    userController.getById(req, res).catch(next);
  },
);

userRoutes.post('/', requirePermission(Permissions.USERS_CREATE), validate(createUserSchema), (req, res, next) => {
  userController.create(req, res).catch(next);
});

userRoutes.put(
  '/:id',
  requireAnyPermission([Permissions.USERS_UPDATE, Permissions.USERS_UPDATE_OWN]),
  validateMultiple({ params: idParamSchema, body: updateUserSchema }),
  (req, res, next) => {
    userController.update(req, res).catch(next);
  },
);

userRoutes.put(
  '/:id/role',
  requirePermission(Permissions.USERS_ASSIGN_ROLE),
  validateMultiple({ params: idParamSchema, body: assignRoleSchema }),
  (req, res, next) => {
    userController.assignRole(req, res).catch(next);
  },
);

userRoutes.patch(
  '/:id/disable',
  requirePermission(Permissions.USERS_DISABLE),
  validateMultiple({ params: idParamSchema, body: disableUserSchema }),
  (req, res, next) => {
    userController.setActive(req, res).catch(next);
  },
);

userRoutes.delete('/:id', requirePermission(Permissions.USERS_DELETE), validate(idParamSchema, 'params'), (req, res, next) => {
  userController.delete(req, res).catch(next);
});

userRoutes.get(
  '/:id/profile',
  requireAnyPermission([Permissions.USERS_READ, Permissions.USERS_READ_OWN]),
  validate(idParamSchema, 'params'),
  (req, res, next) => {
    userController.getProfile(req, res).catch(next);
  },
);

userRoutes.put(
  '/:id/profile',
  requireAnyPermission([Permissions.USERS_UPDATE, Permissions.USERS_UPDATE_OWN]),
  validateMultiple({ params: idParamSchema, body: updateProfileSchema }),
  (req, res, next) => {
    userController.updateProfile(req, res).catch(next);
  },
);

userRoutes.post(
  '/:id/avatar',
  requireAnyPermission([Permissions.USERS_UPDATE, Permissions.USERS_UPDATE_OWN]),
  validateMultiple({
    params: idParamSchema,
    body: z.object({ avatarKey: z.string().min(1) }),
  }),
  (req, res, next) => {
    userController.updateAvatar(req, res).catch(next);
  },
);

export default userRoutes;
