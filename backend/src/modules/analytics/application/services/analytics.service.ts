import { UserModel } from '@modules/users/infrastructure/models/user.model';
import { ProjectModel } from '@modules/projects/infrastructure/models/project.model';
import { TaskModel } from '@modules/tasks/infrastructure/models/task.model';
import { TicketModel } from '@modules/tickets/infrastructure/models/ticket.model';
import { AttendanceModel } from '@modules/hr/infrastructure/models/attendance.model';
import { LeaveModel } from '@modules/hr/infrastructure/models/leave.model';
import { accessControlService } from '@modules/rbac/application/services/accessControl.service';
import { AuthenticatedUser } from '@shared/types/common.types';
import { AuthorizationError, NotFoundError } from '@shared/errors/AppError';
import { Permissions } from '@shared/constants/permissions';
import { ProjectStatus, TaskStatus, TicketStatus, AttendanceStatus, LeaveStatus } from '@shared/constants/enums';

export class AnalyticsService {
  private assertPermission(actor: AuthenticatedUser, permission: string) {
    if (!accessControlService.hasPermission(actor, permission)) {
      throw new AuthorizationError();
    }
  }

  async getAdminDashboard(organizationId: string, actor: AuthenticatedUser) {
    this.assertPermission(actor, Permissions.ANALYTICS_ADMIN);

    const [totalUsers, activeProjects, openTasks, openTickets, attendanceRecords] = await Promise.all([
      UserModel.countDocuments({ organizationId, isActive: true }),
      ProjectModel.countDocuments({ organizationId, status: ProjectStatus.ACTIVE }),
      TaskModel.countDocuments({ organizationId, status: { $nin: [TaskStatus.DONE] } }),
      TicketModel.countDocuments({ organizationId, status: { $nin: [TicketStatus.CLOSED, TicketStatus.RESOLVED] } }),
      AttendanceModel.find({ organizationId }).select('status').exec(),
    ]);

    const present = attendanceRecords.filter((a) => a.status === AttendanceStatus.PRESENT).length;
    const attendanceRate = attendanceRecords.length ? Math.round((present / attendanceRecords.length) * 1000) / 10 : 0;

    const projectStatus = await ProjectModel.aggregate([
      { $match: { organizationId } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);

    const taskByStatus = await TaskModel.aggregate([
      { $match: { organizationId } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);

    const ticketByPriority = await TicketModel.aggregate([
      { $match: { organizationId } },
      { $group: { _id: '$priority', count: { $sum: 1 } } },
    ]);

    return {
      kpis: { totalUsers, activeProjects, openTasks, openTickets, attendanceRate },
      charts: {
        projectStatus: projectStatus.map((p) => ({ status: p._id, count: p.count })),
        taskByStatus: taskByStatus.map((t) => ({ status: t._id, count: t.count })),
        ticketByPriority: ticketByPriority.map((t) => ({ priority: t._id, count: t.count })),
      },
    };
  }

  async getHrDashboard(organizationId: string, actor: AuthenticatedUser) {
    this.assertPermission(actor, Permissions.ANALYTICS_HR);

    const [pendingLeaves, totalEmployees, attendanceToday] = await Promise.all([
      LeaveModel.countDocuments({ organizationId, status: LeaveStatus.PENDING }),
      UserModel.countDocuments({ organizationId, isActive: true }),
      AttendanceModel.countDocuments({ organizationId, status: AttendanceStatus.PRESENT }),
    ]);

    return {
      kpis: { pendingLeaves, totalEmployees, presentToday: attendanceToday },
    };
  }

  async getMemberDashboard(organizationId: string, actor: AuthenticatedUser) {
    this.assertPermission(actor, Permissions.ANALYTICS_MEMBER);

    const [myTasks, myOpenTickets] = await Promise.all([
      TaskModel.countDocuments({ organizationId, assigneeId: actor.id, status: { $nin: [TaskStatus.DONE] } }),
      TicketModel.countDocuments({ organizationId, assigneeId: actor.id, status: { $nin: [TicketStatus.CLOSED] } }),
    ]);

    return { kpis: { myOpenTasks: myTasks, myOpenTickets } };
  }

  async getTeamLeadDashboard(organizationId: string, actor: AuthenticatedUser) {
    this.assertPermission(actor, Permissions.ANALYTICS_TEAM_LEAD);

    const projects = await ProjectModel.countDocuments({ organizationId, teamLeadId: actor.id });
    const teamTasks = await TaskModel.countDocuments({
      organizationId,
      status: { $nin: [TaskStatus.DONE] },
    });

    return { kpis: { myProjects: projects, teamOpenTasks: teamTasks } };
  }

  async getClientDashboard(organizationId: string, actor: AuthenticatedUser) {
    this.assertPermission(actor, Permissions.ANALYTICS_CLIENT);

    const myTickets = await TicketModel.countDocuments({ organizationId, reporterId: actor.id });
    const myProjects = await ProjectModel.countDocuments({ organizationId, clientId: actor.id });

    return { kpis: { myTickets, myProjects } };
  }

  async getProjectAnalytics(projectId: string, organizationId: string, actor: AuthenticatedUser) {
    if (
      !accessControlService.hasPermission(actor, Permissions.PROJECTS_READ_ALL) &&
      !accessControlService.hasPermission(actor, Permissions.PROJECTS_READ_ASSIGNED)
    ) {
      throw new AuthorizationError();
    }

    const project = await ProjectModel.findOne({ _id: projectId, organizationId }).exec();
    if (!project) {
      throw new NotFoundError('Project');
    }

    const [totalTasks, completedTasks, openTickets] = await Promise.all([
      TaskModel.countDocuments({ organizationId, projectId }),
      TaskModel.countDocuments({ organizationId, projectId, status: TaskStatus.DONE }),
      TicketModel.countDocuments({ organizationId, projectId, status: { $nin: [TicketStatus.CLOSED] } }),
    ]);

    return {
      projectId,
      metrics: {
        totalTasks,
        completedTasks,
        progress: totalTasks ? Math.round((completedTasks / totalTasks) * 100) : 0,
        openTickets,
      },
    };
  }

  async getTaskAnalytics(organizationId: string, actor: AuthenticatedUser) {
    this.assertPermission(actor, Permissions.TASKS_READ_ALL);

    const byStatus = await TaskModel.aggregate([
      { $match: { organizationId } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);

    return { byStatus: byStatus.map((s) => ({ status: s._id, count: s.count })) };
  }

  async getTicketAnalytics(organizationId: string, actor: AuthenticatedUser) {
    this.assertPermission(actor, Permissions.TICKETS_READ_ALL);

    const byStatus = await TicketModel.aggregate([
      { $match: { organizationId } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);

    return { byStatus: byStatus.map((s) => ({ status: s._id, count: s.count })) };
  }

  async getAttendanceAnalytics(organizationId: string, actor: AuthenticatedUser) {
    this.assertPermission(actor, Permissions.ATTENDANCE_REPORT);

    const byStatus = await AttendanceModel.aggregate([
      { $match: { organizationId } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);

    return { byStatus: byStatus.map((s) => ({ status: s._id, count: s.count })) };
  }
}

export const analyticsService = new AnalyticsService();
