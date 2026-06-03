import { Request, Response } from 'express';
import { chatService } from '../../application/services/chat.service';
import { sendSuccess } from '@shared/utils/apiResponse';
import { SendMessageInput } from '../../application/services/chat.service';

export class ChatController {
  async listRooms(req: Request, res: Response): Promise<Response> {
    const rooms = await chatService.listRooms(req.user!.organizationId, req.user!);
    return sendSuccess(res, rooms);
  }

  async getRoom(req: Request, res: Response): Promise<Response> {
    const room = await chatService.getRoom(String(req.params.id), req.user!.organizationId, req.user!);
    return sendSuccess(res, room);
  }

  async createDirect(req: Request, res: Response): Promise<Response> {
    const room = await chatService.getOrCreateDirect(req.user!.organizationId, req.body.userId, req.user!);
    return sendSuccess(res, room, { statusCode: 201 });
  }

  async getTeamRoom(req: Request, res: Response): Promise<Response> {
    const room = await chatService.getTeamRoom(String(req.params.teamId), req.user!.organizationId, req.user!);
    return sendSuccess(res, room);
  }

  async getProjectRoom(req: Request, res: Response): Promise<Response> {
    const room = await chatService.getProjectRoom(String(req.params.projectId), req.user!.organizationId, req.user!);
    return sendSuccess(res, room);
  }

  async getTicketRoom(req: Request, res: Response): Promise<Response> {
    const room = await chatService.getTicketRoom(String(req.params.ticketId), req.user!.organizationId, req.user!);
    return sendSuccess(res, room);
  }

  async listMessages(req: Request, res: Response): Promise<Response> {
    const limit = Math.min(100, parseInt(String(req.query.limit ?? '50'), 10) || 50);
    const cursor = req.query.cursor ? String(req.query.cursor) : undefined;
    const messages = await chatService.listMessages(String(req.params.id), req.user!.organizationId, req.user!, limit, cursor);
    return sendSuccess(res, messages);
  }

  async sendMessage(req: Request, res: Response): Promise<Response> {
    const message = await chatService.sendMessage(
      String(req.params.id),
      req.user!.organizationId,
      req.body as SendMessageInput,
      req.user!,
    );
    return sendSuccess(res, message, { statusCode: 201 });
  }

  async markRead(req: Request, res: Response): Promise<Response> {
    const result = await chatService.markRead(String(req.params.id), req.user!.organizationId, req.user!);
    return sendSuccess(res, result);
  }

  async search(req: Request, res: Response): Promise<Response> {
    const q = String(req.query.q ?? '');
    const limit = Math.min(50, parseInt(String(req.query.limit ?? '20'), 10) || 20);
    const results = await chatService.search(req.user!.organizationId, q, req.user!, limit);
    return sendSuccess(res, results);
  }

  async uploadUrl(req: Request, res: Response): Promise<Response> {
    const data = await chatService.getUploadUrl(req.user!.organizationId, req.user!);
    return sendSuccess(res, data);
  }
}

export const chatController = new ChatController();
