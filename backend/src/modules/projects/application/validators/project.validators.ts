import { z } from 'zod';
import { ProjectStatus } from '@shared/constants/enums';

const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/);

export const createProjectSchema = z.object({
  name: z.string().min(2).max(150),
  description: z.string().max(2000).optional(),
  clientId: objectId.optional(),
  teamLeadId: objectId,
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  status: z.nativeEnum(ProjectStatus).optional(),
  memberIds: z.array(objectId).optional(),
  tags: z.array(z.string()).optional(),
});

export const updateProjectSchema = createProjectSchema.partial();

export const addProjectMemberSchema = z.object({
  userId: objectId,
  role: z.enum(['member', 'viewer', 'client']).default('member'),
});

export const updateProjectMemberSchema = z.object({
  role: z.enum(['member', 'viewer', 'client', 'lead']),
});

export const projectIdParamSchema = z.object({ id: objectId });

export const projectMemberParamSchema = z.object({ id: objectId, userId: objectId });
