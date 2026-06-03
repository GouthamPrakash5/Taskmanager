import { Router } from 'express';
import { teamController } from '../controllers/team.controller';
import { authenticate, requirePermission } from '@shared/middleware/auth.middleware';
import { validate, validateMultiple } from '@shared/middleware/validate.middleware';
import {
  createTeamSchema,
  updateTeamSchema,
  addTeamMembersSchema,
  idParamSchema,
} from '@modules/users/application/validators/user.validators';
import { Permissions } from '@shared/constants/permissions';
import { z } from 'zod';

const teamRoutes = Router();

teamRoutes.use(authenticate);

teamRoutes.get('/', requirePermission(Permissions.TEAMS_READ), (req, res, next) => {
  teamController.list(req, res).catch(next);
});

teamRoutes.get('/:id', requirePermission(Permissions.TEAMS_READ), validate(idParamSchema, 'params'), (req, res, next) => {
  teamController.getById(req, res).catch(next);
});

teamRoutes.post('/', requirePermission(Permissions.TEAMS_MANAGE), validate(createTeamSchema), (req, res, next) => {
  teamController.create(req, res).catch(next);
});

teamRoutes.put(
  '/:id',
  requirePermission(Permissions.TEAMS_MANAGE),
  validateMultiple({ params: idParamSchema, body: updateTeamSchema }),
  (req, res, next) => {
    teamController.update(req, res).catch(next);
  },
);

teamRoutes.delete('/:id', requirePermission(Permissions.TEAMS_MANAGE), validate(idParamSchema, 'params'), (req, res, next) => {
  teamController.delete(req, res).catch(next);
});

teamRoutes.post(
  '/:id/members',
  requirePermission(Permissions.TEAMS_MANAGE),
  validateMultiple({ params: idParamSchema, body: addTeamMembersSchema }),
  (req, res, next) => {
    teamController.addMembers(req, res).catch(next);
  },
);

teamRoutes.delete(
  '/:id/members/:userId',
  requirePermission(Permissions.TEAMS_MANAGE),
  validateMultiple({
    params: idParamSchema.extend({ userId: z.string().regex(/^[0-9a-fA-F]{24}$/) }),
  }),
  (req, res, next) => {
    teamController.removeMember(req, res).catch(next);
  },
);

export default teamRoutes;
