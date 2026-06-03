import { getTestAgent } from '../helpers/testApp';

describe('HR Module API Integration', () => {
  let accessToken: string;
  let adminUserId: string;
  let leaveId: string;
  let attendanceId: string;
  let slipId: string;

  beforeAll(async () => {
    const reg = await getTestAgent().post('/api/v1/auth/register').send({
      organizationName: `HR ${Date.now()}`,
      firstName: 'HR',
      lastName: 'Admin',
      email: `hr.${Date.now()}@test.com`,
      password: 'SecurePass1!',
    });
    accessToken = reg.body.data.accessToken;
    adminUserId = reg.body.data.user.id;
  });

  describe('Attendance', () => {
    it('should check in and check out', async () => {
      const checkIn = await getTestAgent()
        .post('/api/v1/attendance/check-in')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ notes: 'Office' });

      expect(checkIn.status).toBe(201);
      expect(checkIn.body.data.checkIn).toBeDefined();
      attendanceId = checkIn.body.data.id;

      const checkOut = await getTestAgent()
        .post('/api/v1/attendance/check-out')
        .set('Authorization', `Bearer ${accessToken}`);

      expect(checkOut.status).toBe(200);
      expect(checkOut.body.data.workHours).toBeGreaterThanOrEqual(0);
    });

    it('should get today attendance', async () => {
      const res = await getTestAgent()
        .get('/api/v1/attendance/today')
        .set('Authorization', `Bearer ${accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.id).toBe(attendanceId);
    });
  });

  describe('Leaves', () => {
    it('should request leave', async () => {
      const res = await getTestAgent()
        .post('/api/v1/leaves')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          type: 'annual',
          startDate: '2026-07-01',
          endDate: '2026-07-03',
          reason: 'Vacation',
        });

      expect(res.status).toBe(201);
      expect(res.body.data.status).toBe('pending');
      leaveId = res.body.data.id;
    });

    it('should approve leave as admin', async () => {
      const res = await getTestAgent()
        .post(`/api/v1/leaves/${leaveId}/approve`)
        .set('Authorization', `Bearer ${accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe('approved');
    });

    it('should return leave balance', async () => {
      const res = await getTestAgent()
        .get('/api/v1/leaves/balance')
        .set('Authorization', `Bearer ${accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.balance).toBeDefined();
      const annual = res.body.data.balance.find((b: { type: string }) => b.type === 'annual');
      expect(annual.used).toBeGreaterThan(0);
    });
  });

  describe('Salary', () => {
    it('should set salary components', async () => {
      const res = await getTestAgent()
        .post('/api/v1/salary/components')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          userId: adminUserId,
          effectiveFrom: '2026-01-01',
          components: {
            basic: 5000,
            hra: 2000,
            allowances: [{ name: 'Transport', amount: 500 }],
            deductions: [{ name: 'Tax', amount: 800 }],
          },
        });

      expect(res.status).toBe(201);
      expect(res.body.data.netSalary).toBe(6700);
    });

    it('should generate salary slip', async () => {
      const res = await getTestAgent()
        .post(`/api/v1/salary/slips/generate/${adminUserId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ month: 6, year: 2026 });

      expect(res.status).toBe(201);
      expect(res.body.data.s3Key).toContain('salary-slips');
      slipId = res.body.data.id;
    });

    it('should download salary slip', async () => {
      const res = await getTestAgent()
        .get(`/api/v1/salary/slips/${slipId}/download`)
        .set('Authorization', `Bearer ${accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.downloadUrl).toBeDefined();
    });
  });
});
