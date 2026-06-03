import { Request, Response } from 'express';
import { taskService } from '../../application/services/task.service';
import { sendSuccess, sendNoContent } from '@shared/utils/apiResponse';
import { parsePaginationQuery } from '@shared/utils/pagination';
import { CreateTaskInput, UpdateTaskInput, MoveTaskInput } from '../../application/services/task.service';
import { TaskPriority, TaskStatus } from '@shared/constants/enums';

export class TaskController {
  async list(req: Request, res: Response): Promise<Response> {
    const { page, limit, search } = parsePaginationQuery(req.query as Record<string, unknown>);
    const q = req.query;
    const status = q.status ? String(q.status).split(',') as TaskStatus[] : undefined;
    const result = await taskService.list(req.user!.organizationId, req.user!, page, limit, {
      search,
      projectId: q.projectId ? String(q.projectId) : undefined,
      sprintId: q.sprintId ? String(q.sprintId) : undefined,
      assigneeId: q.assigneeId ? String(q.assigneeId) : undefined,
      status,
      priority: q.priority ? (String(q.priority) as TaskPriority) : undefined,
      isOverdue: q.isOverdue === 'true',
    });
    return sendSuccess(res, result.tasks, { meta: result.meta });
  }

  async listMy(req: Request, res: Response): Promise<Response> {
    const { page, limit } = parsePaginationQuery(req.query as Record<string, unknown>);
    const result = await taskService.listMy(req.user!.organizationId, req.user!, page, limit);
    return sendSuccess(res, result.tasks, { meta: result.meta });
  }

  async getById(req: Request, res: Response): Promise<Response> {
    const task = await taskService.getById(String(req.params.id), req.user!.organizationId, req.user!);
    return sendSuccess(res, task);
  }

  async create(req: Request, res: Response): Promise<Response> {
    const task = await taskService.create(req.user!.organizationId, req.body as CreateTaskInput, req.user!);
    return sendSuccess(res, task, { statusCode: 201 });
  }

  async update(req: Request, res: Response): Promise<Response> {
    const task = await taskService.update(String(req.params.id), req.user!.organizationId, req.body as UpdateTaskInput, req.user!);
    return sendSuccess(res, task);
  }

  async updateStatus(req: Request, res: Response): Promise<Response> {
    const task = await taskService.updateStatus(String(req.params.id), req.user!.organizationId, req.body.status, req.user!);
    return sendSuccess(res, task);
  }

  async move(req: Request, res: Response): Promise<Response> {
    const task = await taskService.move(String(req.params.id), req.user!.organizationId, req.body as MoveTaskInput, req.user!);
    return sendSuccess(res, task);
  }

  async delete(req: Request, res: Response): Promise<Response> {
    await taskService.delete(String(req.params.id), req.user!.organizationId, req.user!);
    return sendNoContent(res);
  }

  async assign(req: Request, res: Response): Promise<Response> {
    const task = await taskService.assign(String(req.params.id), req.user!.organizationId, req.body.assigneeId, req.user!);
    return sendSuccess(res, task);
  }

  async listSubtasks(req: Request, res: Response): Promise<Response> {
    const subtasks = await taskService.listSubtasks(String(req.params.id), req.user!.organizationId, req.user!);
    return sendSuccess(res, subtasks);
  }

  async createSubtask(req: Request, res: Response): Promise<Response> {
    const subtask = await taskService.createSubtask(String(req.params.id), req.user!.organizationId, req.body.title, req.user!);
    return sendSuccess(res, subtask, { statusCode: 201 });
  }

  async updateSubtask(req: Request, res: Response): Promise<Response> {
    const subtask = await taskService.updateSubtask(String(req.params.id), req.user!.organizationId, req.body, req.user!);
    return sendSuccess(res, subtask);
  }

  async deleteSubtask(req: Request, res: Response): Promise<Response> {
    await taskService.deleteSubtask(String(req.params.id), req.user!.organizationId, req.user!);
    return sendNoContent(res);
  }

  async listComments(req: Request, res: Response): Promise<Response> {
    const comments = await taskService.listComments(String(req.params.id), req.user!.organizationId, req.user!);
    return sendSuccess(res, comments);
  }

  async addComment(req: Request, res: Response): Promise<Response> {
    const comment = await taskService.addComment(String(req.params.id), req.user!.organizationId, req.body.body, req.user!);
    return sendSuccess(res, comment, { statusCode: 201 });
  }

  async listHistory(req: Request, res: Response): Promise<Response> {
    const { page, limit } = parsePaginationQuery(req.query as Record<string, unknown>);
    const result = await taskService.listHistory(String(req.params.id), req.user!.organizationId, req.user!, page, limit);
    return sendSuccess(res, result.history, { meta: result.meta });
  }

  async listTimeLogs(req: Request, res: Response): Promise<Response> {
    const { page, limit } = parsePaginationQuery(req.query as Record<string, unknown>);
    const result = await taskService.listTimeLogs(String(req.params.id), req.user!.organizationId, req.user!, page, limit);
    return sendSuccess(res, { timeLogs: result.timeLogs, totalHours: result.totalHours }, { meta: result.meta });
  }

  async createTimeLog(req: Request, res: Response): Promise<Response> {
    const log = await taskService.createTimeLog(String(req.params.id), req.user!.organizationId, req.body, req.user!);
    return sendSuccess(res, log, { statusCode: 201 });
  }
}

export const taskController = new TaskController();
