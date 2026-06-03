import { z } from 'zod';

const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/);

export const workflowStageIdParamSchema = z.object({ id: objectId });

export const projectWorkflowParamSchema = z.object({ projectId: objectId });

export const submitWorkflowSchema = z.object({ notes: z.string().max(2000).optional() });

export const approvalActionSchema = z.object({ comments: z.string().max(2000).optional() });
