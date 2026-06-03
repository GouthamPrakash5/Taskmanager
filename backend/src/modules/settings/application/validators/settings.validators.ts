import { z } from 'zod';

export const updateOrganizationSettingsSchema = z.object({
  timezone: z.string().min(1).optional(),
  dateFormat: z.string().min(1).optional(),
  workingHours: z
    .object({
      start: z.string().min(1),
      end: z.string().min(1),
    })
    .optional(),
  leavePolicy: z
    .object({
      annualDays: z.number().int().min(0),
    })
    .optional(),
});
