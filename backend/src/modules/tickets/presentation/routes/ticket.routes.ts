import { Router } from 'express';
import { ticketController } from '../controllers/ticket.controller';
import { authenticate, requirePermission, requireAnyPermission } from '@shared/middleware/auth.middleware';
import { validate, validateMultiple } from '@shared/middleware/validate.middleware';
import {
  createTicketSchema,
  updateTicketSchema,
  updateTicketStatusSchema,
  assignTicketSchema,
  createTicketCommentSchema,
  rateTicketSchema,
  ticketIdParamSchema,
  ticketFollowerParamSchema,
} from '../../application/validators/ticket.validators';
import { Permissions } from '@shared/constants/permissions';

const ticketRoutes = Router();

ticketRoutes.use(authenticate);

ticketRoutes.get('/', requirePermission(Permissions.TICKETS_READ_ALL), (req, res, next) => {
  ticketController.list(req, res).catch(next);
});

ticketRoutes.get('/my', requirePermission(Permissions.TICKETS_READ_OWN), (req, res, next) => {
  ticketController.listMy(req, res).catch(next);
});

ticketRoutes.get(
  '/:id',
  requireAnyPermission([Permissions.TICKETS_READ_ALL, Permissions.TICKETS_READ_PROJECT, Permissions.TICKETS_READ_OWN]),
  validate(ticketIdParamSchema, 'params'),
  (req, res, next) => {
    ticketController.getById(req, res).catch(next);
  },
);

ticketRoutes.post('/', requirePermission(Permissions.TICKETS_CREATE), validate(createTicketSchema), (req, res, next) => {
  ticketController.create(req, res).catch(next);
});

ticketRoutes.put(
  '/:id',
  requirePermission(Permissions.TICKETS_UPDATE),
  validateMultiple({ params: ticketIdParamSchema, body: updateTicketSchema }),
  (req, res, next) => {
    ticketController.update(req, res).catch(next);
  },
);

ticketRoutes.patch(
  '/:id/status',
  requirePermission(Permissions.TICKETS_UPDATE),
  validateMultiple({ params: ticketIdParamSchema, body: updateTicketStatusSchema }),
  (req, res, next) => {
    ticketController.updateStatus(req, res).catch(next);
  },
);

ticketRoutes.post(
  '/:id/assign',
  requirePermission(Permissions.TICKETS_ASSIGN),
  validateMultiple({ params: ticketIdParamSchema, body: assignTicketSchema }),
  (req, res, next) => {
    ticketController.assign(req, res).catch(next);
  },
);

ticketRoutes.post(
  '/:id/close',
  requirePermission(Permissions.TICKETS_CLOSE),
  validate(ticketIdParamSchema, 'params'),
  (req, res, next) => {
    ticketController.close(req, res).catch(next);
  },
);

ticketRoutes.post(
  '/:id/reopen',
  requirePermission(Permissions.TICKETS_UPDATE),
  validate(ticketIdParamSchema, 'params'),
  (req, res, next) => {
    ticketController.reopen(req, res).catch(next);
  },
);

ticketRoutes.get(
  '/:id/comments',
  requireAnyPermission([Permissions.TICKETS_READ_ALL, Permissions.TICKETS_READ_PROJECT, Permissions.TICKETS_READ_OWN]),
  validate(ticketIdParamSchema, 'params'),
  (req, res, next) => {
    ticketController.listComments(req, res).catch(next);
  },
);

ticketRoutes.post(
  '/:id/comments',
  requirePermission(Permissions.TICKETS_CREATE),
  validateMultiple({ params: ticketIdParamSchema, body: createTicketCommentSchema }),
  (req, res, next) => {
    ticketController.addComment(req, res).catch(next);
  },
);

ticketRoutes.post(
  '/:id/internal-notes',
  requirePermission(Permissions.TICKETS_INTERNAL_NOTES),
  validateMultiple({ params: ticketIdParamSchema, body: createTicketCommentSchema }),
  (req, res, next) => {
    ticketController.addInternalNote(req, res).catch(next);
  },
);

ticketRoutes.post(
  '/:id/rate',
  requirePermission(Permissions.TICKETS_READ_OWN),
  validateMultiple({ params: ticketIdParamSchema, body: rateTicketSchema }),
  (req, res, next) => {
    ticketController.rate(req, res).catch(next);
  },
);

ticketRoutes.get(
  '/:id/sla',
  requireAnyPermission([Permissions.TICKETS_READ_ALL, Permissions.TICKETS_READ_PROJECT]),
  validate(ticketIdParamSchema, 'params'),
  (req, res, next) => {
    ticketController.getSla(req, res).catch(next);
  },
);

ticketRoutes.get(
  '/:id/followers',
  requireAnyPermission([Permissions.TICKETS_READ_ALL, Permissions.TICKETS_READ_PROJECT]),
  validate(ticketIdParamSchema, 'params'),
  (req, res, next) => {
    ticketController.listFollowers(req, res).catch(next);
  },
);

ticketRoutes.post(
  '/:id/followers',
  requireAnyPermission([Permissions.TICKETS_READ_ALL, Permissions.TICKETS_READ_PROJECT]),
  validate(ticketIdParamSchema, 'params'),
  (req, res, next) => {
    ticketController.follow(req, res).catch(next);
  },
);

ticketRoutes.delete(
  '/:id/followers/:userId',
  requireAnyPermission([Permissions.TICKETS_READ_ALL, Permissions.TICKETS_READ_PROJECT]),
  validate(ticketFollowerParamSchema, 'params'),
  (req, res, next) => {
    ticketController.unfollow(req, res).catch(next);
  },
);

export default ticketRoutes;
