import { z } from 'zod';

const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid ID');

export const createDepartmentSchema = z.object({
  name: z.string().min(2).max(100),
  code: z.string().min(2).max(10).regex(/^[A-Za-z0-9_-]+$/),
  headId: objectId.optional(),
  description: z.string().max(500).optional(),
});

export const updateDepartmentSchema = createDepartmentSchema.partial().extend({
  isActive: z.boolean().optional(),
  headId: objectId.nullable().optional(),
});

export const createTeamSchema = z.object({
  name: z.string().min(2).max(100),
  departmentId: objectId,
  leadId: objectId.optional(),
  memberIds: z.array(objectId).optional(),
  description: z.string().max(500).optional(),
});

export const updateTeamSchema = createTeamSchema.partial().extend({
  isActive: z.boolean().optional(),
  leadId: objectId.nullable().optional(),
});

export const addTeamMembersSchema = z.object({
  memberIds: z.array(objectId).min(1),
});

export const createUserSchema = z.object({
  email: z.string().email(),
  firstName: z.string().min(1).max(50),
  lastName: z.string().min(1).max(50),
  roleId: objectId,
  departmentId: objectId.optional(),
  teamId: objectId.optional(),
  managerId: objectId.optional(),
  phone: z.string().max(20).optional(),
  password: z.string().min(8).optional(),
  sendWelcomeEmail: z.boolean().optional(),
});

export const updateUserSchema = z.object({
  firstName: z.string().min(1).max(50).optional(),
  lastName: z.string().min(1).max(50).optional(),
  phone: z.string().max(20).nullable().optional(),
  departmentId: objectId.nullable().optional(),
  teamId: objectId.nullable().optional(),
  managerId: objectId.nullable().optional(),
});

export const assignRoleSchema = z.object({
  roleId: objectId,
});

export const disableUserSchema = z.object({
  isActive: z.boolean(),
});

export const updateProfileSchema = z.object({
  dateOfJoining: z.string().datetime().or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).optional(),
  dateOfBirth: z.string().datetime().or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).optional(),
  gender: z.string().max(20).optional(),
  designation: z.string().max(100).optional(),
  employmentType: z.enum(['full_time', 'contract', 'intern']).optional(),
  address: z
    .object({
      street: z.string().optional(),
      city: z.string().optional(),
      state: z.string().optional(),
      country: z.string().optional(),
      zip: z.string().optional(),
    })
    .optional(),
  emergencyContact: z
    .object({
      name: z.string().optional(),
      phone: z.string().optional(),
      relation: z.string().optional(),
    })
    .optional(),
});

export const idParamSchema = z.object({ id: objectId });
