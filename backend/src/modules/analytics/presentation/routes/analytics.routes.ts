import { Router } from 'express';
import { analyticsController } from '../controllers/analytics.controller';
import { authenticate, requirePermission } from '@shared/middleware/auth.middleware';
import { Permissions } from '@shared/constants/permissions';
import { z } from 'zod';
import { validate } from '@shared/middleware/validate.middleware';

const analyticsRoutes = Router();

analyticsRoutes.use(authenticate);

const projectIdParam = z.object({ id: z.string().regex(/^[0-9a-fA-F]{24}$/) });

analyticsRoutes.get('/admin', requirePermission(Permissions.ANALYTICS_ADMIN), (req, res, next) => {
  analyticsController.admin(req, res).catch(next);
});

analyticsRoutes.get('/hr', requirePermission(Permissions.ANALYTICS_HR), (req, res, next) => {
  analyticsController.hr(req, res).catch(next);
});

analyticsRoutes.get('/team-lead', requirePermission(Permissions.ANALYTICS_TEAM_LEAD), (req, res, next) => {
  analyticsController.teamLead(req, res).catch(next);
});

analyticsRoutes.get('/member', requirePermission(Permissions.ANALYTICS_MEMBER), (req, res, next) => {
  analyticsController.member(req, res).catch(next);
});

analyticsRoutes.get('/client', requirePermission(Permissions.ANALYTICS_CLIENT), (req, res, next) => {
  analyticsController.client(req, res).catch(next);
});

analyticsRoutes.get('/projects/:id', validate(projectIdParam, 'params'), (req, res, next) => {
  analyticsController.project(req, res).catch(next);
});

analyticsRoutes.get('/tasks', requirePermission(Permissions.TASKS_READ_ALL), (req, res, next) => {
  analyticsController.tasks(req, res).catch(next);
});

analyticsRoutes.get('/tickets', requirePermission(Permissions.TICKETS_READ_ALL), (req, res, next) => {
  analyticsController.tickets(req, res).catch(next);
});

analyticsRoutes.get('/attendance', requirePermission(Permissions.ATTENDANCE_REPORT), (req, res, next) => {
  analyticsController.attendance(req, res).catch(next);
});

analyticsRoutes.get('/workload', requirePermission(Permissions.ANALYTICS_TEAM_LEAD), (req, res, next) => {
  analyticsController.workload(req, res).catch(next);
});

export default analyticsRoutes;
