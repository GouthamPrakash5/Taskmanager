import { getTestAgent } from '../helpers/testApp';

describe('Project Management API Integration', () => {
  let accessToken: string;
  let adminUserId: string;
  let projectId: string;

  beforeAll(async () => {
    const reg = await getTestAgent().post('/api/v1/auth/register').send({
      organizationName: `Projects ${Date.now()}`,
      firstName: 'Lead',
      lastName: 'Admin',
      email: `lead.${Date.now()}@test.com`,
      password: 'SecurePass1!',
    });
    accessToken = reg.body.data.accessToken;
    adminUserId = reg.body.data.user.id;
  });

  it('should create project', async () => {
    const res = await getTestAgent()
      .post('/api/v1/projects')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        name: 'E-Commerce Platform',
        description: 'Build online store',
        teamLeadId: adminUserId,
        status: 'planned',
      });

    expect(res.status).toBe(201);
    expect(res.body.data.name).toBe('E-Commerce Platform');
    projectId = res.body.data.id;
  });

  it('should list projects', async () => {
    const res = await getTestAgent()
      .get('/api/v1/projects')
      .set('Authorization', `Bearer ${accessToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.length).toBe(1);
  });

  it('should get project detail with members', async () => {
    const res = await getTestAgent()
      .get(`/api/v1/projects/${projectId}`)
      .set('Authorization', `Bearer ${accessToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.members.length).toBeGreaterThan(0);
  });

  it('should return project dashboard', async () => {
    const res = await getTestAgent()
      .get(`/api/v1/projects/${projectId}/dashboard`)
      .set('Authorization', `Bearer ${accessToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.metrics).toBeDefined();
  });

  it('should reject invalid clientId on update', async () => {
    const res = await getTestAgent()
      .put(`/api/v1/projects/${projectId}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ clientId: '000000000000000000000099' });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });
});
