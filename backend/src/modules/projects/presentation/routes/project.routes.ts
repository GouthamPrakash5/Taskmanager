import { Router } from 'express';
import { projectController } from '../controllers/project.controller';
import { authenticate, requirePermission, requireAnyPermission } from '@shared/middleware/auth.middleware';
import { validate, validateMultiple } from '@shared/middleware/validate.middleware';
import {
  createProjectSchema,
  updateProjectSchema,
  addProjectMemberSchema,
  updateProjectMemberSchema,
  projectIdParamSchema,
  projectMemberParamSchema,
} from '../../application/validators/project.validators';
import { Permissions } from '@shared/constants/permissions';
import { sprintProjectRoutes } from '@modules/sprints/presentation/routes/sprint.routes';
import { workflowProjectRoutes } from '@modules/workflow/presentation/routes/workflow.routes';

const projectRoutes = Router();

projectRoutes.use(authenticate);

projectRoutes.get(
  '/',
  requireAnyPermission([Permissions.PROJECTS_READ_ALL, Permissions.PROJECTS_READ_ASSIGNED]),
  (req, res, next) => {
    projectController.list(req, res).catch(next);
  },
);

projectRoutes.get('/my', requireAnyPermission([Permissions.PROJECTS_READ_ASSIGNED]), (req, res, next) => {
  projectController.listMy(req, res).catch(next);
});

projectRoutes.use('/:projectId/sprints', sprintProjectRoutes);

projectRoutes.use('/:projectId/workflow', workflowProjectRoutes);

projectRoutes.get(
  '/:id',
  requireAnyPermission([Permissions.PROJECTS_READ_ALL, Permissions.PROJECTS_READ_ASSIGNED]),
  validate(projectIdParamSchema, 'params'),
  (req, res, next) => {
    projectController.getById(req, res).catch(next);
  },
);

projectRoutes.post('/', requirePermission(Permissions.PROJECTS_CREATE), validate(createProjectSchema), (req, res, next) => {
  projectController.create(req, res).catch(next);
});

projectRoutes.put(
  '/:id',
  requirePermission(Permissions.PROJECTS_UPDATE),
  validateMultiple({ params: projectIdParamSchema, body: updateProjectSchema }),
  (req, res, next) => {
    projectController.update(req, res).catch(next);
  },
);

projectRoutes.delete(
  '/:id',
  requirePermission(Permissions.PROJECTS_DELETE),
  validate(projectIdParamSchema, 'params'),
  (req, res, next) => {
    projectController.delete(req, res).catch(next);
  },
);

projectRoutes.get(
  '/:id/dashboard',
  requireAnyPermission([Permissions.PROJECTS_READ_ALL, Permissions.PROJECTS_READ_ASSIGNED]),
  validate(projectIdParamSchema, 'params'),
  (req, res, next) => {
    projectController.dashboard(req, res).catch(next);
  },
);

projectRoutes.get(
  '/:id/backlog',
  requireAnyPermission([Permissions.PROJECTS_READ_ALL, Permissions.PROJECTS_READ_ASSIGNED]),
  validate(projectIdParamSchema, 'params'),
  (req, res, next) => {
    projectController.backlog(req, res).catch(next);
  },
);

projectRoutes.get(
  '/:id/members',
  requireAnyPermission([Permissions.PROJECTS_READ_ALL, Permissions.PROJECTS_READ_ASSIGNED]),
  validate(projectIdParamSchema, 'params'),
  (req, res, next) => {
    projectController.listMembers(req, res).catch(next);
  },
);

projectRoutes.put(
  '/:id/members/:userId',
  requirePermission(Permissions.PROJECTS_ASSIGN_MEMBERS),
  validateMultiple({ params: projectMemberParamSchema, body: updateProjectMemberSchema }),
  (req, res, next) => {
    projectController.updateMember(req, res).catch(next);
  },
);

projectRoutes.post(
  '/:id/members',
  requirePermission(Permissions.PROJECTS_ASSIGN_MEMBERS),
  validateMultiple({ params: projectIdParamSchema, body: addProjectMemberSchema }),
  (req, res, next) => {
    projectController.addMember(req, res).catch(next);
  },
);

projectRoutes.delete(
  '/:id/members/:userId',
  requirePermission(Permissions.PROJECTS_ASSIGN_MEMBERS),
  validate(projectMemberParamSchema, 'params'),
  (req, res, next) => {
    projectController.removeMember(req, res).catch(next);
  },
);

export default projectRoutes;
