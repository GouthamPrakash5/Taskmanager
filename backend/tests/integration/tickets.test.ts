import { getTestAgent } from '../helpers/testApp';

describe('Ticketing API Integration', () => {
  let accessToken: string;
  let adminUserId: string;
  let projectId: string;
  let ticketId: string;

  beforeAll(async () => {
    const reg = await getTestAgent().post('/api/v1/auth/register').send({
      organizationName: `Tickets ${Date.now()}`,
      firstName: 'Ticket',
      lastName: 'Admin',
      email: `ticket.${Date.now()}@test.com`,
      password: 'SecurePass1!',
    });
    accessToken = reg.body.data.accessToken;
    adminUserId = reg.body.data.user.id;

    const project = await getTestAgent()
      .post('/api/v1/projects')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ name: 'Support Portal', teamLeadId: adminUserId });
    projectId = project.body.data.id;
  });

  it('should create ticket with SLA', async () => {
    const res = await getTestAgent()
      .post('/api/v1/tickets')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        title: 'Login page error',
        description: '500 on submit',
        category: 'bug',
        priority: 'high',
        projectId,
      });

    expect(res.status).toBe(201);
    expect(res.body.data.ticketNumber).toMatch(/-/);
    expect(res.body.data.sla.responseDueAt).toBeDefined();
    ticketId = res.body.data.id;
  });

  it('should assign ticket', async () => {
    const res = await getTestAgent()
      .post(`/api/v1/tickets/${ticketId}/assign`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ assigneeId: adminUserId });

    expect(res.status).toBe(200);
    expect(res.body.data.assigneeId).toBe(adminUserId);
  });

  it('should add comment and close ticket', async () => {
    const comment = await getTestAgent()
      .post(`/api/v1/tickets/${ticketId}/comments`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ content: 'Investigating the issue' });

    expect(comment.status).toBe(201);

    const close = await getTestAgent()
      .post(`/api/v1/tickets/${ticketId}/close`)
      .set('Authorization', `Bearer ${accessToken}`);

    expect(close.status).toBe(200);
    expect(close.body.data.status).toBe('closed');
  });

  it('should return SLA status', async () => {
    const res = await getTestAgent()
      .get(`/api/v1/tickets/${ticketId}/sla`)
      .set('Authorization', `Bearer ${accessToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.resolutionDueAt).toBeDefined();
  });
});
