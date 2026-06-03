import { Router } from 'express';
import { sprintController } from '../controllers/sprint.controller';
import { authenticate, requirePermission } from '@shared/middleware/auth.middleware';
import { validate, validateMultiple } from '@shared/middleware/validate.middleware';
import {
  createSprintSchema,
  updateSprintSchema,
  sprintIdParamSchema,
} from '../../application/validators/sprint.validators';
import { Permissions } from '@shared/constants/permissions';

export const sprintProjectRoutes = Router({ mergeParams: true });

sprintProjectRoutes.get('/', requirePermission(Permissions.SPRINTS_READ), (req, res, next) => {
  sprintController.listByProject(req, res).catch(next);
});

sprintProjectRoutes.post(
  '/',
  requirePermission(Permissions.SPRINTS_CREATE),
  validate(createSprintSchema),
  (req, res, next) => {
    sprintController.create(req, res).catch(next);
  },
);

const sprintRoutes = Router();

sprintRoutes.use(authenticate);

sprintRoutes.get('/:id', requirePermission(Permissions.SPRINTS_READ), validate(sprintIdParamSchema, 'params'), (req, res, next) => {
  sprintController.getById(req, res).catch(next);
});

sprintRoutes.put(
  '/:id',
  requirePermission(Permissions.SPRINTS_UPDATE),
  validateMultiple({ params: sprintIdParamSchema, body: updateSprintSchema }),
  (req, res, next) => {
    sprintController.update(req, res).catch(next);
  },
);

sprintRoutes.post(
  '/:id/activate',
  requirePermission(Permissions.SPRINTS_CLOSE),
  validate(sprintIdParamSchema, 'params'),
  (req, res, next) => {
    sprintController.activate(req, res).catch(next);
  },
);

sprintRoutes.post(
  '/:id/close',
  requirePermission(Permissions.SPRINTS_CLOSE),
  validate(sprintIdParamSchema, 'params'),
  (req, res, next) => {
    sprintController.close(req, res).catch(next);
  },
);

sprintRoutes.get(
  '/:id/board',
  requirePermission(Permissions.SPRINTS_READ),
  validate(sprintIdParamSchema, 'params'),
  (req, res, next) => {
    sprintController.board(req, res).catch(next);
  },
);

sprintRoutes.get(
  '/:id/burndown',
  requirePermission(Permissions.SPRINTS_READ),
  validate(sprintIdParamSchema, 'params'),
  (req, res, next) => {
    sprintController.burndown(req, res).catch(next);
  },
);

sprintRoutes.get(
  '/:id/metrics',
  requirePermission(Permissions.SPRINTS_READ),
  validate(sprintIdParamSchema, 'params'),
  (req, res, next) => {
    sprintController.metrics(req, res).catch(next);
  },
);

export default sprintRoutes;
