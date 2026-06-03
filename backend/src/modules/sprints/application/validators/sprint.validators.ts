import { z } from 'zod';

const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/);

export const createSprintSchema = z.object({
  name: z.string().min(2).max(100),
  goal: z.string().max(1000).optional(),
  startDate: z.string(),
  endDate: z.string(),
});

export const updateSprintSchema = createSprintSchema.partial();

export const sprintIdParamSchema = z.object({ id: objectId });

export const projectSprintParamSchema = z.object({ projectId: objectId });
