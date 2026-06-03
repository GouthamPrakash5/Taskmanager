import { Router } from 'express';
import rbacRoutes from '@modules/rbac/presentation/routes/rbac.routes';
import departmentRoutes from '@modules/organization/presentation/routes/department.routes';
import teamRoutes from '@modules/organization/presentation/routes/team.routes';
import userRoutes from '@modules/users/presentation/routes/user.routes';
import projectRoutes from '@modules/projects/presentation/routes/project.routes';
import sprintRoutes from '@modules/sprints/presentation/routes/sprint.routes';
import taskRoutes, { subtaskRoutes } from '@modules/tasks/presentation/routes/task.routes';
import ticketRoutes from '@modules/tickets/presentation/routes/ticket.routes';
import { attendanceRoutes, leaveRoutes, salaryRoutes } from '@modules/hr/presentation/routes/hr.routes';
import notificationRoutes from '@modules/notifications/presentation/routes/notification.routes';
import chatRoutes from '@modules/chat/presentation/routes/chat.routes';
import analyticsRoutes from '@modules/analytics/presentation/routes/analytics.routes';
import workflowRoutes, { workflowProjectRoutes } from '@modules/workflow/presentation/routes/workflow.routes';
import auditRoutes from '@modules/audit/presentation/routes/audit.routes';
import settingsRoutes from '@modules/settings/presentation/routes/settings.routes';

const apiRoutes = Router();

apiRoutes.use(rbacRoutes);
apiRoutes.use('/departments', departmentRoutes);
apiRoutes.use('/teams', teamRoutes);
apiRoutes.use('/users', userRoutes);
apiRoutes.use('/projects', projectRoutes);
apiRoutes.use('/sprints', sprintRoutes);
apiRoutes.use('/tasks', taskRoutes);
apiRoutes.use('/subtasks', subtaskRoutes);
apiRoutes.use('/tickets', ticketRoutes);
apiRoutes.use('/attendance', attendanceRoutes);
apiRoutes.use('/leaves', leaveRoutes);
apiRoutes.use('/salary', salaryRoutes);
apiRoutes.use('/notifications', notificationRoutes);
apiRoutes.use('/chat', chatRoutes);
apiRoutes.use('/analytics', analyticsRoutes);
apiRoutes.use('/workflow', workflowRoutes);
apiRoutes.use('/audit-logs', auditRoutes);
apiRoutes.use('/settings', settingsRoutes);

export default apiRoutes;
