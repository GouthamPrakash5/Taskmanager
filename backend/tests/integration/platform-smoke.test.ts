import { getTestAgent } from '../helpers/testApp';

/**
 * Single end-to-end journey across modules — catches wiring regressions in the central router.
 */
describe('Platform smoke (cross-module)', () => {
  it('runs register → project → sprint → task → ticket → HR → analytics', async () => {
    const agent = getTestAgent();
    const email = `smoke.${Date.now()}@platform.test`;

    const reg = await agent.post('/api/v1/auth/register').send({
      organizationName: `Smoke Org ${Date.now()}`,
      firstName: 'Smoke',
      lastName: 'Tester',
      email,
      password: 'SecurePass1!',
    });
    expect(reg.status).toBe(201);
    const token = reg.body.data.accessToken as string;
    const userId = reg.body.data.user.id as string;
    const auth = { Authorization: `Bearer ${token}` };

    const health = await agent.get('/health');
    expect(health.status).toBe(200);

    const project = await agent
      .post('/api/v1/projects')
      .set(auth)
      .send({ name: 'Smoke Project', teamLeadId: userId });
    expect(project.status).toBe(201);
    const projectId = project.body.data.id as string;

    const sprint = await agent
      .post(`/api/v1/projects/${projectId}/sprints`)
      .set(auth)
      .send({
        name: 'Smoke Sprint',
        startDate: '2026-06-01',
        endDate: '2026-06-14',
      });
    expect(sprint.status).toBe(201);
    const sprintId = sprint.body.data.id as string;

    await agent.post(`/api/v1/sprints/${sprintId}/activate`).set(auth).expect(200);

    const task = await agent.post('/api/v1/tasks').set(auth).send({
      title: 'Smoke task',
      projectId,
      sprintId,
      assigneeId: userId,
      storyPoints: 3,
      priority: 'medium',
    });
    expect(task.status).toBe(201);

    const ticket = await agent.post('/api/v1/tickets').set(auth).send({
      title: 'Smoke ticket',
      description: 'Regression check',
      category: 'support',
      priority: 'medium',
      projectId,
    });
    expect(ticket.status).toBe(201);

    const checkIn = await agent
      .post('/api/v1/attendance/check-in')
      .set(auth)
      .send({ notes: 'Smoke run' });
    expect(checkIn.status).toBe(201);

    const dashboard = await agent.get('/api/v1/analytics/admin').set(auth);
    expect(dashboard.status).toBe(200);
    expect(dashboard.body.data.kpis.totalUsers).toBeGreaterThanOrEqual(1);

    const me = await agent.get('/api/v1/auth/me').set(auth);
    expect(me.status).toBe(200);
    expect(me.body.data.user.email).toBe(email);
  });
});
