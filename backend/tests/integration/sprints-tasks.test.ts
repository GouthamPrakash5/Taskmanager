import { getTestAgent } from '../helpers/testApp';

describe('Sprint & Task API Integration', () => {
  let accessToken: string;
  let adminUserId: string;
  let projectId: string;
  let sprintId: string;
  let taskId: string;

  beforeAll(async () => {
    const reg = await getTestAgent().post('/api/v1/auth/register').send({
      organizationName: `SprintTask ${Date.now()}`,
      firstName: 'Sprint',
      lastName: 'Lead',
      email: `sprint.${Date.now()}@test.com`,
      password: 'SecurePass1!',
    });
    accessToken = reg.body.data.accessToken;
    adminUserId = reg.body.data.user.id;

    const project = await getTestAgent()
      .post('/api/v1/projects')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ name: 'Sprint Project', teamLeadId: adminUserId });
    projectId = project.body.data.id;
  });

  it('should create sprint', async () => {
    const res = await getTestAgent()
      .post(`/api/v1/projects/${projectId}/sprints`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        name: 'Sprint 1',
        goal: 'MVP delivery',
        startDate: '2026-06-01',
        endDate: '2026-06-14',
      });

    expect(res.status).toBe(201);
    expect(res.body.data.name).toBe('Sprint 1');
    sprintId = res.body.data.id;
  });

  it('should activate sprint', async () => {
    const res = await getTestAgent()
      .post(`/api/v1/sprints/${sprintId}/activate`)
      .set('Authorization', `Bearer ${accessToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('active');
  });

  it('should create task in sprint', async () => {
    const res = await getTestAgent()
      .post('/api/v1/tasks')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        title: 'Build login page',
        projectId,
        sprintId,
        assigneeId: adminUserId,
        storyPoints: 5,
        priority: 'high',
      });

    expect(res.status).toBe(201);
    expect(res.body.data.taskId).toMatch(/-/);
    taskId = res.body.data.id;
  });

  it('should move task on kanban board', async () => {
    const res = await getTestAgent()
      .patch(`/api/v1/tasks/${taskId}/move`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ status: 'in_progress', position: 0 });

    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('in_progress');
  });

  it('should return sprint board with tasks', async () => {
    const res = await getTestAgent()
      .get(`/api/v1/sprints/${sprintId}/board`)
      .set('Authorization', `Bearer ${accessToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.columns).toBeDefined();
    const inProgress = res.body.data.columns.find((c: { status: string }) => c.status === 'in_progress');
    expect(inProgress.tasks.length).toBeGreaterThan(0);
  });

  it('should add task comment', async () => {
    const res = await getTestAgent()
      .post(`/api/v1/tasks/${taskId}/comments`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ body: 'Started implementation' });

    expect(res.status).toBe(201);
    expect(res.body.data.body).toBe('Started implementation');
  });
});
