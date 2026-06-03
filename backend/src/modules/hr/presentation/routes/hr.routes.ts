import { Router } from 'express';
import { attendanceController } from '../controllers/attendance.controller';
import { leaveController } from '../controllers/leave.controller';
import { salaryController } from '../controllers/salary.controller';
import { authenticate, requirePermission } from '@shared/middleware/auth.middleware';
import { validate, validateMultiple } from '@shared/middleware/validate.middleware';
import {
  checkInSchema,
  updateAttendanceSchema,
  attendanceIdParamSchema,
  createLeaveSchema,
  rejectLeaveSchema,
  leaveIdParamSchema,
  setSalaryComponentsSchema,
  salaryUserParamSchema,
  generateSlipSchema,
  salarySlipIdParamSchema,
} from '../../application/validators/hr.validators';
import { Permissions } from '@shared/constants/permissions';

export const attendanceRoutes = Router();
attendanceRoutes.use(authenticate);

attendanceRoutes.post('/check-in', requirePermission(Permissions.ATTENDANCE_CHECKIN), validate(checkInSchema), (req, res, next) => {
  attendanceController.checkIn(req, res).catch(next);
});

attendanceRoutes.post('/check-out', requirePermission(Permissions.ATTENDANCE_CHECKIN), (req, res, next) => {
  attendanceController.checkOut(req, res).catch(next);
});

attendanceRoutes.get('/today', requirePermission(Permissions.ATTENDANCE_READ_OWN), (req, res, next) => {
  attendanceController.today(req, res).catch(next);
});

attendanceRoutes.get('/my', requirePermission(Permissions.ATTENDANCE_READ_OWN), (req, res, next) => {
  attendanceController.myHistory(req, res).catch(next);
});

attendanceRoutes.get('/', requirePermission(Permissions.ATTENDANCE_READ_ALL), (req, res, next) => {
  attendanceController.listAll(req, res).catch(next);
});

attendanceRoutes.get('/report', requirePermission(Permissions.ATTENDANCE_REPORT), (req, res, next) => {
  attendanceController.report(req, res).catch(next);
});

attendanceRoutes.put(
  '/:id',
  requirePermission(Permissions.ATTENDANCE_MANAGE),
  validateMultiple({ params: attendanceIdParamSchema, body: updateAttendanceSchema }),
  (req, res, next) => {
    attendanceController.update(req, res).catch(next);
  },
);

export const leaveRoutes = Router();
leaveRoutes.use(authenticate);

leaveRoutes.get('/balance', requirePermission(Permissions.LEAVES_READ_OWN), (req, res, next) => {
  leaveController.balance(req, res).catch(next);
});

leaveRoutes.get('/my', requirePermission(Permissions.LEAVES_READ_OWN), (req, res, next) => {
  leaveController.listMy(req, res).catch(next);
});

leaveRoutes.get('/pending', requirePermission(Permissions.LEAVES_APPROVE), (req, res, next) => {
  leaveController.listPending(req, res).catch(next);
});

leaveRoutes.get('/', requirePermission(Permissions.LEAVES_READ_ALL), (req, res, next) => {
  leaveController.list(req, res).catch(next);
});

leaveRoutes.get('/:id', requirePermission(Permissions.LEAVES_READ_OWN), validate(leaveIdParamSchema, 'params'), (req, res, next) => {
  leaveController.getById(req, res).catch(next);
});

leaveRoutes.post('/', requirePermission(Permissions.LEAVES_CREATE), validate(createLeaveSchema), (req, res, next) => {
  leaveController.create(req, res).catch(next);
});

leaveRoutes.post('/:id/approve', requirePermission(Permissions.LEAVES_APPROVE), validate(leaveIdParamSchema, 'params'), (req, res, next) => {
  leaveController.approve(req, res).catch(next);
});

leaveRoutes.post(
  '/:id/reject',
  requirePermission(Permissions.LEAVES_APPROVE),
  validateMultiple({ params: leaveIdParamSchema, body: rejectLeaveSchema }),
  (req, res, next) => {
    leaveController.reject(req, res).catch(next);
  },
);

leaveRoutes.post('/:id/cancel', requirePermission(Permissions.LEAVES_CREATE), validate(leaveIdParamSchema, 'params'), (req, res, next) => {
  leaveController.cancel(req, res).catch(next);
});

export const salaryRoutes = Router();
salaryRoutes.use(authenticate);

salaryRoutes.get('/components', requirePermission(Permissions.SALARY_READ_ALL), (req, res, next) => {
  salaryController.listComponents(req, res).catch(next);
});

salaryRoutes.get('/components/:userId', requirePermission(Permissions.SALARY_READ_ALL), validate(salaryUserParamSchema, 'params'), (req, res, next) => {
  salaryController.getUserComponents(req, res).catch(next);
});

salaryRoutes.post('/components', requirePermission(Permissions.SALARY_READ_ALL), validate(setSalaryComponentsSchema), (req, res, next) => {
  salaryController.setComponents(req, res).catch(next);
});

salaryRoutes.get('/slips/my', requirePermission(Permissions.SALARY_READ_OWN), (req, res, next) => {
  salaryController.listMySlips(req, res).catch(next);
});

salaryRoutes.get('/slips', requirePermission(Permissions.SALARY_READ_ALL), (req, res, next) => {
  salaryController.listAllSlips(req, res).catch(next);
});

salaryRoutes.get('/slips/:id/download', requirePermission(Permissions.SALARY_READ_OWN), validate(salarySlipIdParamSchema, 'params'), (req, res, next) => {
  salaryController.downloadSlip(req, res).catch(next);
});

salaryRoutes.get('/slips/:id', requirePermission(Permissions.SALARY_READ_OWN), validate(salarySlipIdParamSchema, 'params'), (req, res, next) => {
  salaryController.getSlipById(req, res).catch(next);
});

salaryRoutes.post('/slips/generate', requirePermission(Permissions.SALARY_GENERATE), validate(generateSlipSchema), (req, res, next) => {
  salaryController.generateBatch(req, res).catch(next);
});

salaryRoutes.post(
  '/slips/generate/:userId',
  requirePermission(Permissions.SALARY_GENERATE),
  validateMultiple({ params: salaryUserParamSchema, body: generateSlipSchema }),
  (req, res, next) => {
    salaryController.generateForUser(req, res).catch(next);
  },
);
