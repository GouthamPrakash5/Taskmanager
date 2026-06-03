import { Router } from 'express';
import { taskController } from '../controllers/task.controller';
import { authenticate, requirePermission, requireAnyPermission } from '@shared/middleware/auth.middleware';
import { validate, validateMultiple } from '@shared/middleware/validate.middleware';
import {
  createTaskSchema,
  updateTaskSchema,
  updateTaskStatusSchema,
  moveTaskSchema,
  assignTaskSchema,
  createSubtaskSchema,
  updateSubtaskSchema,
  createCommentSchema,
  createTimeLogSchema,
  taskIdParamSchema,
  subtaskIdParamSchema,
} from '../../application/validators/task.validators';
import { Permissions } from '@shared/constants/permissions';

const taskRoutes = Router();

taskRoutes.use(authenticate);

taskRoutes.get('/', requirePermission(Permissions.TASKS_READ_ALL), (req, res, next) => {
  taskController.list(req, res).catch(next);
});

taskRoutes.get('/my', requirePermission(Permissions.TASKS_READ_ASSIGNED), (req, res, next) => {
  taskController.listMy(req, res).catch(next);
});

taskRoutes.get(
  '/:id',
  requireAnyPermission([Permissions.TASKS_READ_ALL, Permissions.TASKS_READ_ASSIGNED]),
  validate(taskIdParamSchema, 'params'),
  (req, res, next) => {
    taskController.getById(req, res).catch(next);
  },
);

taskRoutes.post('/', requirePermission(Permissions.TASKS_CREATE), validate(createTaskSchema), (req, res, next) => {
  taskController.create(req, res).catch(next);
});

taskRoutes.put(
  '/:id',
  requireAnyPermission([Permissions.TASKS_UPDATE, Permissions.TASKS_UPDATE_ASSIGNED]),
  validateMultiple({ params: taskIdParamSchema, body: updateTaskSchema }),
  (req, res, next) => {
    taskController.update(req, res).catch(next);
  },
);

taskRoutes.patch(
  '/:id/status',
  requireAnyPermission([Permissions.TASKS_UPDATE, Permissions.TASKS_UPDATE_ASSIGNED]),
  validateMultiple({ params: taskIdParamSchema, body: updateTaskStatusSchema }),
  (req, res, next) => {
    taskController.updateStatus(req, res).catch(next);
  },
);

taskRoutes.patch(
  '/:id/move',
  requireAnyPermission([Permissions.TASKS_UPDATE, Permissions.TASKS_UPDATE_ASSIGNED]),
  validateMultiple({ params: taskIdParamSchema, body: moveTaskSchema }),
  (req, res, next) => {
    taskController.move(req, res).catch(next);
  },
);

taskRoutes.delete(
  '/:id',
  requirePermission(Permissions.TASKS_DELETE),
  validate(taskIdParamSchema, 'params'),
  (req, res, next) => {
    taskController.delete(req, res).catch(next);
  },
);

taskRoutes.post(
  '/:id/assign',
  requirePermission(Permissions.TASKS_ASSIGN),
  validateMultiple({ params: taskIdParamSchema, body: assignTaskSchema }),
  (req, res, next) => {
    taskController.assign(req, res).catch(next);
  },
);

taskRoutes.get(
  '/:id/subtasks',
  requireAnyPermission([Permissions.TASKS_READ_ALL, Permissions.TASKS_READ_ASSIGNED]),
  validate(taskIdParamSchema, 'params'),
  (req, res, next) => {
    taskController.listSubtasks(req, res).catch(next);
  },
);

taskRoutes.post(
  '/:id/subtasks',
  requireAnyPermission([Permissions.TASKS_UPDATE, Permissions.TASKS_UPDATE_ASSIGNED]),
  validateMultiple({ params: taskIdParamSchema, body: createSubtaskSchema }),
  (req, res, next) => {
    taskController.createSubtask(req, res).catch(next);
  },
);

taskRoutes.get(
  '/:id/comments',
  requireAnyPermission([Permissions.TASKS_READ_ALL, Permissions.TASKS_READ_ASSIGNED]),
  validate(taskIdParamSchema, 'params'),
  (req, res, next) => {
    taskController.listComments(req, res).catch(next);
  },
);

taskRoutes.post(
  '/:id/comments',
  requirePermission(Permissions.TASKS_COMMENT),
  validateMultiple({ params: taskIdParamSchema, body: createCommentSchema }),
  (req, res, next) => {
    taskController.addComment(req, res).catch(next);
  },
);

taskRoutes.get(
  '/:id/history',
  requireAnyPermission([Permissions.TASKS_READ_ALL, Permissions.TASKS_READ_ASSIGNED]),
  validate(taskIdParamSchema, 'params'),
  (req, res, next) => {
    taskController.listHistory(req, res).catch(next);
  },
);

taskRoutes.get(
  '/:id/time-logs',
  requireAnyPermission([Permissions.TASKS_READ_ALL, Permissions.TASKS_READ_ASSIGNED]),
  validate(taskIdParamSchema, 'params'),
  (req, res, next) => {
    taskController.listTimeLogs(req, res).catch(next);
  },
);

taskRoutes.post(
  '/:id/time-logs',
  requirePermission(Permissions.TASKS_TIME_LOG),
  validateMultiple({ params: taskIdParamSchema, body: createTimeLogSchema }),
  (req, res, next) => {
    taskController.createTimeLog(req, res).catch(next);
  },
);

const subtaskRoutes = Router();
subtaskRoutes.use(authenticate);

subtaskRoutes.put(
  '/:id',
  requireAnyPermission([Permissions.TASKS_UPDATE, Permissions.TASKS_UPDATE_ASSIGNED]),
  validateMultiple({ params: subtaskIdParamSchema, body: updateSubtaskSchema }),
  (req, res, next) => {
    taskController.updateSubtask(req, res).catch(next);
  },
);

subtaskRoutes.delete(
  '/:id',
  requireAnyPermission([Permissions.TASKS_UPDATE, Permissions.TASKS_UPDATE_ASSIGNED]),
  validate(subtaskIdParamSchema, 'params'),
  (req, res, next) => {
    taskController.deleteSubtask(req, res).catch(next);
  },
);

export { subtaskRoutes };
export default taskRoutes;
