import { z } from 'zod';
import { TaskPriority, TicketCategory, TicketStatus } from '@shared/constants/enums';

const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/);

export const createTicketSchema = z.object({
  title: z.string().min(2).max(300),
  description: z.string().max(5000).optional(),
  category: z.nativeEnum(TicketCategory).optional(),
  priority: z.nativeEnum(TaskPriority).optional(),
  projectId: objectId,
  tags: z.array(z.string()).optional(),
});

export const updateTicketSchema = createTicketSchema.partial().omit({ projectId: true });

export const updateTicketStatusSchema = z.object({ status: z.nativeEnum(TicketStatus) });

export const assignTicketSchema = z.object({ assigneeId: objectId });

export const createTicketCommentSchema = z.object({ content: z.string().min(1).max(5000) });

export const rateTicketSchema = z.object({
  rating: z.number().min(1).max(5),
  feedback: z.string().max(1000).optional(),
});

export const ticketIdParamSchema = z.object({ id: objectId });

export const ticketFollowerParamSchema = z.object({ id: objectId, userId: objectId });
