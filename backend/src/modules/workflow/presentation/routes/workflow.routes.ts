import { Router } from 'express';
import { workflowController } from '../controllers/workflow.controller';
import { authenticate, requirePermission } from '@shared/middleware/auth.middleware';
import { validate, validateMultiple } from '@shared/middleware/validate.middleware';
import {
  workflowStageIdParamSchema,
  projectWorkflowParamSchema,
  submitWorkflowSchema,
  approvalActionSchema,
} from '../../application/validators/workflow.validators';
import { Permissions } from '@shared/constants/permissions';

export const workflowProjectRoutes = Router({ mergeParams: true });

workflowProjectRoutes.get('/', requirePermission(Permissions.WORKFLOW_READ), validate(projectWorkflowParamSchema, 'params'), (req, res, next) => {
  workflowController.listByProject(req, res).catch(next);
});

workflowProjectRoutes.post('/init', requirePermission(Permissions.PROJECTS_UPDATE), validate(projectWorkflowParamSchema, 'params'), (req, res, next) => {
  workflowController.init(req, res).catch(next);
});

const workflowRoutes = Router();

workflowRoutes.use(authenticate);

workflowRoutes.get('/stages/:id', requirePermission(Permissions.WORKFLOW_READ), validate(workflowStageIdParamSchema, 'params'), (req, res, next) => {
  workflowController.getStage(req, res).catch(next);
});

workflowRoutes.patch('/stages/:id/start', requirePermission(Permissions.WORKFLOW_SUBMIT), validate(workflowStageIdParamSchema, 'params'), (req, res, next) => {
  workflowController.start(req, res).catch(next);
});

workflowRoutes.post(
  '/stages/:id/submit',
  requirePermission(Permissions.WORKFLOW_SUBMIT),
  validateMultiple({ params: workflowStageIdParamSchema, body: submitWorkflowSchema }),
  (req, res, next) => {
    workflowController.submit(req, res).catch(next);
  },
);

workflowRoutes.post(
  '/stages/:id/approve',
  requirePermission(Permissions.WORKFLOW_APPROVE),
  validateMultiple({ params: workflowStageIdParamSchema, body: approvalActionSchema }),
  (req, res, next) => {
    workflowController.approve(req, res).catch(next);
  },
);

workflowRoutes.post(
  '/stages/:id/approve/client',
  requirePermission(Permissions.WORKFLOW_APPROVE_CLIENT),
  validateMultiple({ params: workflowStageIdParamSchema, body: approvalActionSchema }),
  (req, res, next) => {
    workflowController.approveClient(req, res).catch(next);
  },
);

workflowRoutes.post(
  '/stages/:id/reject',
  requirePermission(Permissions.WORKFLOW_APPROVE),
  validateMultiple({ params: workflowStageIdParamSchema, body: approvalActionSchema }),
  (req, res, next) => {
    workflowController.reject(req, res).catch(next);
  },
);

workflowRoutes.post(
  '/stages/:id/rework',
  requirePermission(Permissions.WORKFLOW_APPROVE),
  validateMultiple({ params: workflowStageIdParamSchema, body: approvalActionSchema }),
  (req, res, next) => {
    workflowController.rework(req, res).catch(next);
  },
);

workflowRoutes.get('/stages/:id/approvals', requirePermission(Permissions.WORKFLOW_READ), validate(workflowStageIdParamSchema, 'params'), (req, res, next) => {
  workflowController.listApprovals(req, res).catch(next);
});

export default workflowRoutes;
