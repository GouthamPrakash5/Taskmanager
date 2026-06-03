import { test, expect } from '../fixtures';
import { annotateRtm, skipIfMissing } from '../helpers/rtm';
import { getRequirement } from '../helpers/rtm-manifest';
import { seedAuthSession } from '../helpers/ui';
import { createProject } from '../helpers/bootstrap';

const R023 = getRequirement('REQ-023')!;
const R024 = getRequirement('REQ-024')!;
const R025 = getRequirement('REQ-025')!;
const R026 = getRequirement('REQ-026')!;
const R027 = getRequirement('REQ-027')!;

async function createTicket(api: import('../helpers/api').ApiClient, admin: import('../helpers/api').AuthSession, projectId: string) {
  const res = await api.json<{ id: string; ticketNumber: string }>('POST', '/tickets', {
    token: admin.accessToken,
    body: {
      title: 'RTM Ticket',
      description: 'Test',
      category: 'bug',
      priority: 'high',
      projectId,
    },
    expectStatus: 201,
  });
  return res.body.data as { id: string; ticketNumber: string };
}

test.describe('REQ-023 — Create Ticket', () => {
  test('UI', async ({ page, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-023', 'ui');
    await seedAuthSession(page, admin);
    await page.goto('/tickets');
    await expect(page.getByRole('heading', { name: 'Tickets' })).toBeVisible();
  });
  test('API — success', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-023', 'success');
    const { projectId } = await createProject(api, admin);
    const t = await createTicket(api, admin, projectId);
    expect(t.ticketNumber).toBeTruthy();
  });
  test('validation', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-023', 'validation');
    const res = await api.json('POST', '/tickets', { token: admin.accessToken, body: { title: '' } });
    expect(res.status).toBe(400);
  });
  test('permissions', async ({ api }, testInfo) => {
    annotateRtm(testInfo, 'REQ-023', 'permissions');
    expect((await api.json('POST', '/tickets', { body: {} })).status).toBe(401);
  });
  test('failure', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-023', 'failure');
    const { projectId } = await createProject(api, admin);
    const res = await api.json('POST', '/tickets', {
      token: admin.accessToken,
      body: { title: 'T', projectId: '000000000000000000000099', category: 'bug', priority: 'low' },
    });
    expect([400, 404]).toContain(res.status);
  });
});

test.describe('REQ-024 — Ticket Assignment', () => {
  test('UI', async ({}, testInfo) => {
    skipIfMissing(testInfo, 'REQ-024', 'ui', R024.ui, 'Ticket details UI missing');
  });
  test('API — assign', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-024', 'api');
    const { projectId } = await createProject(api, admin);
    const t = await createTicket(api, admin, projectId);
    await api.json('POST', `/tickets/${t.id}/assign`, {
      token: admin.accessToken,
      body: { assigneeId: admin.user.id },
      expectStatus: 200,
    });
  });
  test('validation', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-024', 'validation');
    const { projectId } = await createProject(api, admin);
    const t = await createTicket(api, admin, projectId);
    const res = await api.json('POST', `/tickets/${t.id}/assign`, {
      token: admin.accessToken,
      body: { assigneeId: '000000000000000000000099' },
    });
    expect(res.status).toBe(400);
  });
  test('permissions', async ({ api }, testInfo) => {
    annotateRtm(testInfo, 'REQ-024', 'permissions');
    expect((await api.json('POST', '/tickets/x/assign', { body: {} })).status).toBe(401);
  });
  test('success', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-024', 'success');
    const { projectId } = await createProject(api, admin);
    const t = await createTicket(api, admin, projectId);
    const assigned = await api.json('POST', `/tickets/${t.id}/assign`, {
      token: admin.accessToken,
      body: { assigneeId: admin.user.id },
      expectStatus: 200,
    });
    expect(assigned.body.data).toBeDefined();
  });
  test('failure', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-024', 'failure');
    expect(
      (await api.json('POST', '/tickets/000000000000000000000099/assign', {
        token: admin.accessToken,
        body: { assigneeId: admin.user.id },
      })).status,
    ).toBe(404);
  });
});

test.describe('REQ-025 — Ticket Comments', () => {
  test('UI', async ({}, testInfo) => {
    skipIfMissing(testInfo, 'REQ-025', 'ui', R025.ui, 'Ticket detail UI missing');
  });
  test('API — comment', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-025', 'api');
    const { projectId } = await createProject(api, admin);
    const t = await createTicket(api, admin, projectId);
    await api.json('POST', `/tickets/${t.id}/comments`, {
      token: admin.accessToken,
      body: { content: 'Reply' },
      expectStatus: 201,
    });
  });
  test('API — attachments', async ({}, testInfo) => {
    skipIfMissing(testInfo, 'REQ-025', 'api', 'partial', 'Ticket attachment API missing');
  });
  test('validation', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-025', 'validation');
    const { projectId } = await createProject(api, admin);
    const t = await createTicket(api, admin, projectId);
    const res = await api.json('POST', `/tickets/${t.id}/comments`, {
      token: admin.accessToken,
      body: { content: '' },
    });
    expect(res.status).toBe(400);
  });
  test('permissions', async ({ api }, testInfo) => {
    annotateRtm(testInfo, 'REQ-025', 'permissions');
    expect((await api.json('POST', '/tickets/x/comments', { body: { content: 'x' } })).status).toBe(401);
  });
  test('success', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-025', 'success');
    const { projectId } = await createProject(api, admin);
    const t = await createTicket(api, admin, projectId);
    await api.json('POST', `/tickets/${t.id}/comments`, {
      token: admin.accessToken,
      body: { content: 'OK' },
      expectStatus: 201,
    });
  });
  test('failure', async ({}, testInfo) => {
    skipIfMissing(testInfo, 'REQ-025', 'failure', 'partial', 'Attachment failure N/A');
  });
});

test.describe('REQ-026 — SLA Tracking', () => {
  test('UI', async ({}, testInfo) => {
    skipIfMissing(testInfo, 'REQ-026', 'ui', R026.ui, 'Ticket SLA dashboard UI missing');
  });
  test('API — SLA on create and get', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-026', 'api');
    const { projectId } = await createProject(api, admin);
    const t = await createTicket(api, admin, projectId);
    const sla = await api.json('GET', `/tickets/${t.id}/sla`, { token: admin.accessToken, expectStatus: 200 });
    expect((sla.body.data as { responseDueAt: string }).responseDueAt).toBeDefined();
  });
  test('validation', async ({}, testInfo) => {
    skipIfMissing(testInfo, 'REQ-026', 'validation', 'full', 'SLA derived from priority');
  });
  test('permissions', async ({ api }, testInfo) => {
    annotateRtm(testInfo, 'REQ-026', 'permissions');
    expect((await api.json('GET', '/tickets/x/sla')).status).toBe(401);
  });
  test('success', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-026', 'success');
    const { projectId } = await createProject(api, admin);
    const t = await createTicket(api, admin, projectId);
    await api.json('GET', `/tickets/${t.id}/sla`, { token: admin.accessToken, expectStatus: 200 });
  });
  test('failure', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-026', 'failure');
    expect((await api.json('GET', '/tickets/000000000000000000000099/sla', { token: admin.accessToken })).status).toBe(404);
  });
});

test.describe('REQ-027 — CSAT Rating', () => {
  test('UI', async ({}, testInfo) => {
    skipIfMissing(testInfo, 'REQ-027', 'ui', R027.ui, 'Ticket closure rating UI missing');
  });
  test('API — rate ticket', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-027', 'api');
    const { projectId } = await createProject(api, admin);
    const t = await createTicket(api, admin, projectId);
    await api.json('POST', `/tickets/${t.id}/close`, { token: admin.accessToken, expectStatus: 200 });
    await api.json('POST', `/tickets/${t.id}/rate`, {
      token: admin.accessToken,
      body: { rating: 5, feedback: 'Great' },
      expectStatus: 200,
    });
  });
  test('validation', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-027', 'validation');
    const { projectId } = await createProject(api, admin);
    const t = await createTicket(api, admin, projectId);
    const res = await api.json('POST', `/tickets/${t.id}/rate`, {
      token: admin.accessToken,
      body: { rating: 99 },
    });
    expect(res.status).toBe(400);
  });
  test('permissions', async ({ api }, testInfo) => {
    annotateRtm(testInfo, 'REQ-027', 'permissions');
    expect((await api.json('POST', '/tickets/x/rate', { body: { rating: 5 } })).status).toBe(401);
  });
  test('success', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-027', 'success');
    const { projectId } = await createProject(api, admin);
    const t = await createTicket(api, admin, projectId);
    await api.json('POST', `/tickets/${t.id}/rate`, {
      token: admin.accessToken,
      body: { rating: 4 },
      expectStatus: 200,
    });
  });
  test('failure', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-027', 'failure');
    const res = await api.json('POST', '/tickets/000000000000000000000099/rate', {
      token: admin.accessToken,
      body: { rating: 5 },
    });
    expect(res.status).toBe(404);
  });
});
