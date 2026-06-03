import { z } from 'zod';
import { TaskPriority, TaskStatus } from '@shared/constants/enums';

const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/);

export const createTaskSchema = z.object({
  title: z.string().min(2).max(300),
  description: z.string().max(5000).optional(),
  acceptanceCriteria: z.array(z.string()).optional(),
  projectId: objectId,
  sprintId: objectId.optional(),
  assigneeId: objectId.optional(),
  priority: z.nativeEnum(TaskPriority).optional(),
  startDate: z.string().optional(),
  dueDate: z.string().optional(),
  estimateHours: z.number().min(0).optional(),
  storyPoints: z.number().min(0).optional(),
  tags: z.array(z.string()).optional(),
});

export const updateTaskSchema = createTaskSchema.partial().extend({
  status: z.nativeEnum(TaskStatus).optional(),
  sprintId: objectId.nullable().optional(),
  assigneeId: objectId.nullable().optional(),
});

export const updateTaskStatusSchema = z.object({ status: z.nativeEnum(TaskStatus) });

export const moveTaskSchema = z.object({
  status: z.nativeEnum(TaskStatus),
  position: z.number().min(0),
  sprintId: objectId.nullable().optional(),
});

export const assignTaskSchema = z.object({ assigneeId: objectId });

export const createSubtaskSchema = z.object({ title: z.string().min(1).max(300) });

export const updateSubtaskSchema = z.object({
  title: z.string().min(1).max(300).optional(),
  isCompleted: z.boolean().optional(),
});

export const createCommentSchema = z.object({ body: z.string().min(1).max(5000) });

export const createTimeLogSchema = z.object({
  hours: z.number().min(0.25).max(24),
  description: z.string().max(1000).optional(),
  loggedAt: z.string().optional(),
});

export const taskIdParamSchema = z.object({ id: objectId });

export const subtaskIdParamSchema = z.object({ id: objectId });
