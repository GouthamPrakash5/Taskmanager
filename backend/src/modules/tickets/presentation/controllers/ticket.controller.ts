import { Request, Response } from 'express';
import { ticketService } from '../../application/services/ticket.service';
import { sendSuccess } from '@shared/utils/apiResponse';
import { parsePaginationQuery } from '@shared/utils/pagination';
import { CreateTicketInput, UpdateTicketInput } from '../../application/services/ticket.service';
import { TaskPriority, TicketStatus } from '@shared/constants/enums';

export class TicketController {
  async list(req: Request, res: Response): Promise<Response> {
    const { page, limit, search } = parsePaginationQuery(req.query as Record<string, unknown>);
    const status = req.query.status ? String(req.query.status).split(',') as TicketStatus[] : undefined;
    const result = await ticketService.list(req.user!.organizationId, req.user!, page, limit, {
      search,
      projectId: req.query.projectId ? String(req.query.projectId) : undefined,
      status,
      priority: req.query.priority ? (String(req.query.priority) as TaskPriority) : undefined,
    });
    return sendSuccess(res, result.tickets, { meta: result.meta });
  }

  async listMy(req: Request, res: Response): Promise<Response> {
    const { page, limit } = parsePaginationQuery(req.query as Record<string, unknown>);
    const result = await ticketService.listMy(req.user!.organizationId, req.user!, page, limit);
    return sendSuccess(res, result.tickets, { meta: result.meta });
  }

  async getById(req: Request, res: Response): Promise<Response> {
    const ticket = await ticketService.getById(String(req.params.id), req.user!.organizationId, req.user!);
    return sendSuccess(res, ticket);
  }

  async create(req: Request, res: Response): Promise<Response> {
    const ticket = await ticketService.create(req.user!.organizationId, req.body as CreateTicketInput, req.user!);
    return sendSuccess(res, ticket, { statusCode: 201 });
  }

  async update(req: Request, res: Response): Promise<Response> {
    const ticket = await ticketService.update(String(req.params.id), req.user!.organizationId, req.body as UpdateTicketInput, req.user!);
    return sendSuccess(res, ticket);
  }

  async updateStatus(req: Request, res: Response): Promise<Response> {
    const ticket = await ticketService.updateStatus(String(req.params.id), req.user!.organizationId, req.body.status, req.user!);
    return sendSuccess(res, ticket);
  }

  async assign(req: Request, res: Response): Promise<Response> {
    const ticket = await ticketService.assign(String(req.params.id), req.user!.organizationId, req.body.assigneeId, req.user!);
    return sendSuccess(res, ticket);
  }

  async close(req: Request, res: Response): Promise<Response> {
    const ticket = await ticketService.close(String(req.params.id), req.user!.organizationId, req.user!);
    return sendSuccess(res, ticket);
  }

  async reopen(req: Request, res: Response): Promise<Response> {
    const ticket = await ticketService.reopen(String(req.params.id), req.user!.organizationId, req.user!);
    return sendSuccess(res, ticket);
  }

  async listComments(req: Request, res: Response): Promise<Response> {
    const comments = await ticketService.listComments(String(req.params.id), req.user!.organizationId, req.user!);
    return sendSuccess(res, comments);
  }

  async addComment(req: Request, res: Response): Promise<Response> {
    const comment = await ticketService.addComment(String(req.params.id), req.user!.organizationId, req.body.content, req.user!);
    return sendSuccess(res, comment, { statusCode: 201 });
  }

  async addInternalNote(req: Request, res: Response): Promise<Response> {
    const note = await ticketService.addInternalNote(String(req.params.id), req.user!.organizationId, req.body.content, req.user!);
    return sendSuccess(res, note, { statusCode: 201 });
  }

  async rate(req: Request, res: Response): Promise<Response> {
    const ticket = await ticketService.rate(String(req.params.id), req.user!.organizationId, req.body.rating, req.body.feedback ?? '', req.user!);
    return sendSuccess(res, ticket);
  }

  async getSla(req: Request, res: Response): Promise<Response> {
    const sla = await ticketService.getSla(String(req.params.id), req.user!.organizationId, req.user!);
    return sendSuccess(res, sla);
  }

  async listFollowers(req: Request, res: Response): Promise<Response> {
    const followers = await ticketService.listFollowers(String(req.params.id), req.user!.organizationId, req.user!);
    return sendSuccess(res, followers);
  }

  async follow(req: Request, res: Response): Promise<Response> {
    const followers = await ticketService.follow(String(req.params.id), req.user!.organizationId, req.user!);
    return sendSuccess(res, followers, { statusCode: 201 });
  }

  async unfollow(req: Request, res: Response): Promise<Response> {
    const followers = await ticketService.unfollow(String(req.params.id), req.user!.organizationId, String(req.params.userId), req.user!);
    return sendSuccess(res, followers);
  }
}

export const ticketController = new TicketController();
