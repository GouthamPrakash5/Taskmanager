import { Router } from 'express';
import { notificationController } from '../controllers/notification.controller';
import { authenticate, requirePermission } from '@shared/middleware/auth.middleware';
import { validate, validateMultiple } from '@shared/middleware/validate.middleware';
import {
  notificationIdParamSchema,
  updateNotificationPreferencesSchema,
} from '../../application/validators/notification.validators';
import { Permissions } from '@shared/constants/permissions';

const notificationRoutes = Router();

notificationRoutes.use(authenticate);
notificationRoutes.use(requirePermission(Permissions.NOTIFICATIONS_READ));

notificationRoutes.get('/', (req, res, next) => {
  notificationController.list(req, res).catch(next);
});

notificationRoutes.get('/unread-count', (req, res, next) => {
  notificationController.unreadCount(req, res).catch(next);
});

notificationRoutes.patch('/read-all', (req, res, next) => {
  notificationController.markAllRead(req, res).catch(next);
});

notificationRoutes.get('/preferences', (req, res, next) => {
  notificationController.getPreferences(req, res).catch(next);
});

notificationRoutes.put('/preferences', validate(updateNotificationPreferencesSchema), (req, res, next) => {
  notificationController.updatePreferences(req, res).catch(next);
});

notificationRoutes.patch('/:id/read', validate(notificationIdParamSchema, 'params'), (req, res, next) => {
  notificationController.markRead(req, res).catch(next);
});

notificationRoutes.delete('/:id', validate(notificationIdParamSchema, 'params'), (req, res, next) => {
  notificationController.dismiss(req, res).catch(next);
});

export default notificationRoutes;
