import { z } from 'zod';

const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/);

export const directRoomSchema = z.object({ userId: objectId });

export const sendMessageSchema = z.object({
  content: z.string().min(1).max(5000),
  type: z.enum(['text', 'file', 'system']).optional(),
  replyToId: objectId.optional(),
});

export const roomIdParamSchema = z.object({ id: objectId });

export const messageIdParamSchema = z.object({ id: objectId });

export const teamRoomParamSchema = z.object({ teamId: objectId });

export const projectRoomParamSchema = z.object({ projectId: objectId });

export const ticketRoomParamSchema = z.object({ ticketId: objectId });
