import { getTestAgent } from '../helpers/testApp';

describe('Chat, Workflow & Analytics Integration', () => {
  let accessToken: string;
  let adminUserId: string;
  let projectId: string;
  let workflowStageId: string;
  let chatRoomId: string;

  beforeAll(async () => {
    const reg = await getTestAgent().post('/api/v1/auth/register').send({
      organizationName: `CWA ${Date.now()}`,
      firstName: 'Admin',
      lastName: 'User',
      email: `cwa.${Date.now()}@test.com`,
      password: 'SecurePass1!',
    });
    accessToken = reg.body.data.accessToken;
    adminUserId = reg.body.data.user.id;

    const project = await getTestAgent()
      .post('/api/v1/projects')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ name: 'Workflow Project', teamLeadId: adminUserId });
    projectId = project.body.data.id;
  });

  describe('Workflow', () => {
    it('should initialize 7-stage workflow', async () => {
      const res = await getTestAgent()
        .post(`/api/v1/projects/${projectId}/workflow/init`)
        .set('Authorization', `Bearer ${accessToken}`);

      expect(res.status).toBe(201);
      expect(res.body.data.length).toBe(7);
      workflowStageId = res.body.data[0].id;
    });

    it('should start and approve intake stage', async () => {
      const start = await getTestAgent()
        .patch(`/api/v1/workflow/stages/${workflowStageId}/start`)
        .set('Authorization', `Bearer ${accessToken}`);

      expect(start.status).toBe(200);
      expect(start.body.data.status).toBe('in_progress');

      const submit = await getTestAgent()
        .post(`/api/v1/workflow/stages/${workflowStageId}/submit`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ notes: 'Ready for approval' });

      expect(submit.status).toBe(200);
      expect(submit.body.data.status).toBe('submitted');

      const approve = await getTestAgent()
        .post(`/api/v1/workflow/stages/${workflowStageId}/approve`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ comments: 'Approved' });

      expect(approve.status).toBe(200);
      expect(approve.body.data.status).toBe('approved');
    });
  });

  describe('Chat', () => {
    it('should create project chat room and send message', async () => {
      const room = await getTestAgent()
        .post(`/api/v1/chat/rooms/project/${projectId}`)
        .set('Authorization', `Bearer ${accessToken}`);

      expect(room.status).toBe(200);
      chatRoomId = room.body.data.id;

      const msg = await getTestAgent()
        .post(`/api/v1/chat/rooms/${chatRoomId}/messages`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ content: 'Hello team!' });

      expect(msg.status).toBe(201);
      expect(msg.body.data.content).toBe('Hello team!');

      const messages = await getTestAgent()
        .get(`/api/v1/chat/rooms/${chatRoomId}/messages`)
        .set('Authorization', `Bearer ${accessToken}`);

      expect(messages.status).toBe(200);
      expect(messages.body.data.length).toBe(1);
    });
  });

  describe('Analytics', () => {
    it('should return admin dashboard KPIs', async () => {
      const res = await getTestAgent()
        .get('/api/v1/analytics/admin')
        .set('Authorization', `Bearer ${accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.kpis.totalUsers).toBeGreaterThan(0);
      expect(res.body.data.charts).toBeDefined();
    });

    it('should return project analytics', async () => {
      const res = await getTestAgent()
        .get(`/api/v1/analytics/projects/${projectId}`)
        .set('Authorization', `Bearer ${accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.metrics).toBeDefined();
    });

    it('should return 404 for unknown project analytics', async () => {
      const res = await getTestAgent()
        .get('/api/v1/analytics/projects/000000000000000000000099')
        .set('Authorization', `Bearer ${accessToken}`);

      expect(res.status).toBe(404);
    });
  });
});
