import { z } from 'zod';
import { AttendanceStatus, LeaveType } from '@shared/constants/enums';

const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/);

export const checkInSchema = z.object({
  lat: z.number().optional(),
  lng: z.number().optional(),
  notes: z.string().max(500).optional(),
});

export const updateAttendanceSchema = z.object({
  status: z.nativeEnum(AttendanceStatus).optional(),
  checkIn: z.string().optional(),
  checkOut: z.string().optional(),
  notes: z.string().max(500).optional(),
});

export const attendanceIdParamSchema = z.object({ id: objectId });

export const createLeaveSchema = z.object({
  type: z.nativeEnum(LeaveType),
  startDate: z.string(),
  endDate: z.string(),
  reason: z.string().max(1000).optional(),
});

export const rejectLeaveSchema = z.object({
  reason: z.string().min(1).max(1000),
});

export const leaveIdParamSchema = z.object({ id: objectId });

export const setSalaryComponentsSchema = z.object({
  userId: objectId,
  effectiveFrom: z.string(),
  components: z.object({
    basic: z.number().min(0),
    hra: z.number().min(0),
    allowances: z.array(z.object({ name: z.string(), amount: z.number().min(0) })).optional(),
    deductions: z.array(z.object({ name: z.string(), amount: z.number().min(0) })).optional(),
  }),
  currency: z.string().length(3).optional(),
});

export const salaryUserParamSchema = z.object({ userId: objectId });

export const generateSlipSchema = z.object({
  month: z.number().min(1).max(12),
  year: z.number().min(2000).max(2100),
});

export const salarySlipIdParamSchema = z.object({ id: objectId });
