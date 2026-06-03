import { getTestAgent } from '../helpers/testApp';

describe('User Management API Integration', () => {
  let accessToken: string;
  let organizationId: string;
  let developerRoleId: string;
  let departmentId: string;
  let teamId: string;
  let createdUserId: string;

  const admin = {
    organizationName: `UserMgmt ${Date.now()}`,
    firstName: 'Admin',
    lastName: 'User',
    email: `admin.um.${Date.now()}@test.com`,
    password: 'SecurePass1!',
  };

  beforeAll(async () => {
    const reg = await getTestAgent().post('/api/v1/auth/register').send(admin);
    accessToken = reg.body.data.accessToken;
    organizationId = reg.body.data.organization.id;

    const roles = await getTestAgent()
      .get('/api/v1/roles')
      .set('Authorization', `Bearer ${accessToken}`);
    developerRoleId = roles.body.data.find((r: { slug: string }) => r.slug === 'developer').id;
  });

  describe('Departments', () => {
    it('should create department', async () => {
      const res = await getTestAgent()
        .post('/api/v1/departments')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'Engineering', code: 'ENG', description: 'Engineering dept' });

      expect(res.status).toBe(201);
      expect(res.body.data.code).toBe('ENG');
      departmentId = res.body.data.id;
    });

    it('should list departments', async () => {
      const res = await getTestAgent()
        .get('/api/v1/departments')
        .set('Authorization', `Bearer ${accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.length).toBeGreaterThan(0);
    });
  });

  describe('Teams', () => {
    it('should create team', async () => {
      const res = await getTestAgent()
        .post('/api/v1/teams')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'Platform Team', departmentId, description: 'Core platform' });

      expect(res.status).toBe(201);
      teamId = res.body.data.id;
    });

    it('should list teams', async () => {
      const res = await getTestAgent()
        .get('/api/v1/teams')
        .set('Authorization', `Bearer ${accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.length).toBe(1);
    });
  });

  describe('Users', () => {
    it('should create user', async () => {
      const res = await getTestAgent()
        .post('/api/v1/users')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          email: `dev.${Date.now()}@test.com`,
          firstName: 'Jane',
          lastName: 'Developer',
          roleId: developerRoleId,
          departmentId,
          teamId,
          sendWelcomeEmail: false,
        });

      expect(res.status).toBe(201);
      expect(res.body.data.user.roleSlug).toBe('developer');
      expect(res.body.data.user.email).toBeDefined();
      createdUserId = res.body.data.user.id;
    });

    it('should list users', async () => {
      const res = await getTestAgent()
        .get('/api/v1/users')
        .set('Authorization', `Bearer ${accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.meta.total).toBeGreaterThanOrEqual(2);
    });

    it('should get user profile', async () => {
      const res = await getTestAgent()
        .get(`/api/v1/users/${createdUserId}/profile`)
        .set('Authorization', `Bearer ${accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.employeeId).toMatch(/^EMP-/);
    });

    it('should update employee profile', async () => {
      const res = await getTestAgent()
        .put(`/api/v1/users/${createdUserId}/profile`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ designation: 'Senior Developer', employmentType: 'full_time' });

      expect(res.status).toBe(200);
      expect(res.body.data.designation).toBe('Senior Developer');
    });

    it('should disable user', async () => {
      const res = await getTestAgent()
        .patch(`/api/v1/users/${createdUserId}/disable`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ isActive: false });

      expect(res.status).toBe(200);
      expect(res.body.data.isActive).toBe(false);
    });
  });
});
