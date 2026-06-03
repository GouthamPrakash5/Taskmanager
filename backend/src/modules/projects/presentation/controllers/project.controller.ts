import { Request, Response } from 'express';
import { projectService } from '../../application/services/project.service';
import { sendSuccess, sendNoContent } from '@shared/utils/apiResponse';
import { parsePaginationQuery } from '@shared/utils/pagination';
import { CreateProjectInput, UpdateProjectInput } from '../../application/services/project.service';
import { ProjectStatus } from '@shared/constants/enums';

export class ProjectController {
  async list(req: Request, res: Response): Promise<Response> {
    const { page, limit, search } = parsePaginationQuery(req.query as Record<string, unknown>);
    const status = req.query.status ? (String(req.query.status) as ProjectStatus) : undefined;
    const result = await projectService.list(req.user!.organizationId, req.user!, page, limit, { search, status });
    return sendSuccess(res, result.projects, { meta: result.meta });
  }

  async listMy(req: Request, res: Response): Promise<Response> {
    return this.list(req, res);
  }

  async getById(req: Request, res: Response): Promise<Response> {
    const project = await projectService.getById(String(req.params.id), req.user!.organizationId, req.user!);
    return sendSuccess(res, project);
  }

  async create(req: Request, res: Response): Promise<Response> {
    const project = await projectService.create(
      req.user!.organizationId,
      req.body as CreateProjectInput,
      req.user!,
    );
    return sendSuccess(res, project, { statusCode: 201 });
  }

  async update(req: Request, res: Response): Promise<Response> {
    const project = await projectService.update(
      String(req.params.id),
      req.user!.organizationId,
      req.body as UpdateProjectInput,
      req.user!,
    );
    return sendSuccess(res, project);
  }

  async delete(req: Request, res: Response): Promise<Response> {
    await projectService.delete(String(req.params.id), req.user!.organizationId, req.user!);
    return sendNoContent(res);
  }

  async dashboard(req: Request, res: Response): Promise<Response> {
    const data = await projectService.getDashboard(String(req.params.id), req.user!.organizationId, req.user!);
    return sendSuccess(res, data);
  }

  async addMember(req: Request, res: Response): Promise<Response> {
    const project = await projectService.addMember(
      String(req.params.id),
      req.user!.organizationId,
      req.body.userId,
      req.body.role,
      req.user!,
    );
    return sendSuccess(res, project);
  }

  async removeMember(req: Request, res: Response): Promise<Response> {
    const project = await projectService.removeMember(
      String(req.params.id),
      req.user!.organizationId,
      String(req.params.userId),
      req.user!,
    );
    return sendSuccess(res, project);
  }

  async listMembers(req: Request, res: Response): Promise<Response> {
    const members = await projectService.listMembers(String(req.params.id), req.user!.organizationId, req.user!);
    return sendSuccess(res, members);
  }

  async updateMember(req: Request, res: Response): Promise<Response> {
    const member = await projectService.updateMemberRole(
      String(req.params.id),
      req.user!.organizationId,
      String(req.params.userId),
      req.body.role,
      req.user!,
    );
    return sendSuccess(res, member);
  }

  async backlog(req: Request, res: Response): Promise<Response> {
    const { page, limit } = parsePaginationQuery(req.query as Record<string, unknown>);
    const result = await projectService.getBacklog(String(req.params.id), req.user!.organizationId, req.user!, page, limit);
    return sendSuccess(res, result.tasks, { meta: result.meta });
  }
}

export const projectController = new ProjectController();
