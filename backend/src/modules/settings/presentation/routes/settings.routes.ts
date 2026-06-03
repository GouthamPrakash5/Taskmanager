import { Router } from 'express';
import { settingsController } from '../controllers/settings.controller';
import { authenticate, requirePermission } from '@shared/middleware/auth.middleware';
import { validate } from '@shared/middleware/validate.middleware';
import { Permissions } from '@shared/constants/permissions';
import { updateOrganizationSettingsSchema } from '../../application/validators/settings.validators';

const settingsRoutes = Router();

settingsRoutes.use(authenticate);

settingsRoutes.get('/organization/public', (req, res, next) => {
  settingsController.getOrganizationPublic(req, res).catch(next);
});

settingsRoutes.get('/organization', requirePermission(Permissions.SETTINGS_MANAGE), (req, res, next) => {
  settingsController.getOrganization(req, res).catch(next);
});

settingsRoutes.put(
  '/organization',
  requirePermission(Permissions.SETTINGS_MANAGE),
  validate(updateOrganizationSettingsSchema),
  (req, res, next) => {
    settingsController.updateOrganization(req, res).catch(next);
  },
);

export default settingsRoutes;
