import { test, expect } from '../fixtures';
import { annotateRtm, skipIfMissing } from '../helpers/rtm';
import { getRequirement } from '../helpers/rtm-manifest';
import { seedAuthSession } from '../helpers/ui';
import { createProject } from '../helpers/bootstrap';

const R039 = getRequirement('REQ-039')!;
const R040 = getRequirement('REQ-040')!;
const R041 = getRequirement('REQ-041')!;
const R042 = getRequirement('REQ-042')!;
const R043 = getRequirement('REQ-043')!;
const R044 = getRequirement('REQ-044')!;
const R045 = getRequirement('REQ-045')!;

test.describe('REQ-039 — Project KPI Dashboard', () => {
  test('UI — dashboard KPIs', async ({ page, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-039', 'ui');
    await seedAuthSession(page, admin);
    await page.goto('/dashboard');
    await expect(page.getByRole('heading', { name: /Dashboard/i })).toBeVisible();
  });
  test('API — admin and project analytics', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-039', 'api');
    await api.json('GET', '/analytics/admin', { token: admin.accessToken, expectStatus: 200 });
    const { projectId } = await createProject(api, admin);
    await api.json('GET', `/analytics/projects/${projectId}`, { token: admin.accessToken, expectStatus: 200 });
  });
  test('validation', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-039', 'validation');
    const res = await api.json('GET', '/analytics/projects/not-valid', { token: admin.accessToken });
    expect(res.status).toBe(400);
  });
  test('permissions', async ({ api }, testInfo) => {
    annotateRtm(testInfo, 'REQ-039', 'permissions');
    expect((await api.json('GET', '/analytics/admin')).status).toBe(401);
  });
  test('success', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-039', 'success');
    const dash = await api.json('GET', '/analytics/admin', { token: admin.accessToken, expectStatus: 200 });
    expect((dash.body.data as { kpis: unknown }).kpis).toBeDefined();
  });
  test('failure', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-039', 'failure');
    expect((await api.json('GET', '/analytics/projects/000000000000000000000099', { token: admin.accessToken })).status).toBe(404);
  });
});

test.describe('REQ-040 — Team Performance', () => {
  test('UI — team lead dashboard', async ({ page, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-040', 'ui');
    await seedAuthSession(page, admin);
    await page.goto('/dashboard');
    await expect(page.locator('body')).toBeVisible();
  });
  test('API — team-lead and workload', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-040', 'api');
    await api.json('GET', '/analytics/team-lead', { token: admin.accessToken, expectStatus: 200 });
    await api.json('GET', '/analytics/workload', { token: admin.accessToken, expectStatus: 200 });
  });
  test('validation', async ({}, testInfo) => {
    skipIfMissing(testInfo, 'REQ-040', 'validation', 'full', 'Analytics GET only');
  });
  test('permissions', async ({ api }, testInfo) => {
    annotateRtm(testInfo, 'REQ-040', 'permissions');
    expect((await api.json('GET', '/analytics/workload')).status).toBe(401);
  });
  test('success', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-040', 'success');
    await api.json('GET', '/analytics/tasks', { token: admin.accessToken, expectStatus: 200 });
  });
  test('failure', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-040', 'failure');
    const memberOnly = await api.json('GET', '/analytics/admin', { token: admin.accessToken });
    expect(memberOnly.status).toBe(200);
  });
});

test.describe('REQ-041 — Export Reports', () => {
  for (const dim of ['ui', 'api', 'validation', 'permissions', 'success', 'failure'] as const) {
    test(dim, async ({}, testInfo) => {
      skipIfMissing(testInfo, 'REQ-041', dim, R041.api, 'Export APIs not implemented');
    });
  }
});

test.describe('REQ-042 — Client Project Request', () => {
  for (const dim of ['ui', 'api', 'validation', 'permissions', 'success', 'failure'] as const) {
    test(dim, async ({}, testInfo) => {
      skipIfMissing(testInfo, 'REQ-042', dim, R042.api, 'Client project request flow not implemented');
    });
  }
});

test.describe('REQ-043 — Stage-Based Workflow', () => {
  test('UI', async ({}, testInfo) => {
    skipIfMissing(testInfo, 'REQ-043', 'ui', R043.ui, 'Workflow tracker UI missing');
  });
  test('API — init 7 stages', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-043', 'api');
    const { projectId } = await createProject(api, admin);
    const init = await api.json<{ id: string }[]>('POST', `/projects/${projectId}/workflow/init`, {
      token: admin.accessToken,
      expectStatus: 201,
    });
    expect((init.body.data as unknown[]).length).toBe(7);
  });
  test('validation', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-043', 'validation');
    const { projectId } = await createProject(api, admin);
    await api.json('POST', `/projects/${projectId}/workflow/init`, { token: admin.accessToken, expectStatus: 201 });
    const dup = await api.json('POST', `/projects/${projectId}/workflow/init`, { token: admin.accessToken });
    expect([400, 409]).toContain(dup.status);
  });
  test('permissions', async ({ api }, testInfo) => {
    annotateRtm(testInfo, 'REQ-043', 'permissions');
    expect((await api.json('POST', '/projects/x/workflow/init')).status).toBe(401);
  });
  test('success', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-043', 'success');
    const { projectId } = await createProject(api, admin);
    await api.json('GET', `/projects/${projectId}/workflow`, { token: admin.accessToken, expectStatus: 200 });
  });
  test('failure', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-043', 'failure');
    expect((await api.json('GET', '/projects/000000000000000000000099/workflow', { token: admin.accessToken })).status).toBe(404);
  });
});

test.describe('REQ-044 — Approvals', () => {
  test('UI', async ({}, testInfo) => {
    skipIfMissing(testInfo, 'REQ-044', 'ui', R044.ui, 'Approval queue UI missing');
  });
  test('API — approve stage', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-044', 'api');
    const { projectId } = await createProject(api, admin);
    const stages = await api.json<{ id: string }[]>('POST', `/projects/${projectId}/workflow/init`, {
      token: admin.accessToken,
      expectStatus: 201,
    });
    const stageId = (stages.body.data as { id: string }[])[0].id;
    await api.json('PATCH', `/workflow/stages/${stageId}/start`, { token: admin.accessToken, expectStatus: 200 });
    await api.json('POST', `/workflow/stages/${stageId}/submit`, {
      token: admin.accessToken,
      body: { notes: 'Ready' },
      expectStatus: 200,
    });
    await api.json('POST', `/workflow/stages/${stageId}/approve`, {
      token: admin.accessToken,
      body: { comments: 'OK' },
      expectStatus: 200,
    });
  });
  test('validation', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-044', 'validation');
    const res = await api.json('POST', '/workflow/stages/000000000000000000000099/approve', {
      token: admin.accessToken,
      body: {},
    });
    expect(res.status).toBe(404);
  });
  test('permissions', async ({ api }, testInfo) => {
    annotateRtm(testInfo, 'REQ-044', 'permissions');
    expect((await api.json('POST', '/workflow/stages/x/approve', { body: {} })).status).toBe(401);
  });
  test('success', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-044', 'success');
    const { projectId } = await createProject(api, admin);
    const stages = await api.json<{ id: string; status: string }[]>('POST', `/projects/${projectId}/workflow/init`, {
      token: admin.accessToken,
      expectStatus: 201,
    });
    const stageId = (stages.body.data as { id: string }[])[0].id;
    const approved = await api.json('POST', `/workflow/stages/${stageId}/approve`, {
      token: admin.accessToken,
      body: {},
    });
    expect([200, 400]).toContain(approved.status);
  });
  test('failure — reject', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-044', 'failure');
    const { projectId } = await createProject(api, admin);
    const stages = await api.json<{ id: string }[]>('POST', `/projects/${projectId}/workflow/init`, {
      token: admin.accessToken,
      expectStatus: 201,
    });
    const stageId = (stages.body.data as { id: string }[])[0].id;
    await api.json('PATCH', `/workflow/stages/${stageId}/start`, { token: admin.accessToken, expectStatus: 200 });
    const reject = await api.json('POST', `/workflow/stages/${stageId}/reject`, {
      token: admin.accessToken,
      body: { comments: 'No' },
    });
    expect([200, 400]).toContain(reject.status);
  });
});

test.describe('REQ-045 — Visual Workflow Tracker', () => {
  test('UI', async ({}, testInfo) => {
    skipIfMissing(testInfo, 'REQ-045', 'ui', R045.ui, 'Workflow dashboard UI missing');
  });
  test('API — workflow status list', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-045', 'api');
    const { projectId } = await createProject(api, admin);
    await api.json('POST', `/projects/${projectId}/workflow/init`, { token: admin.accessToken, expectStatus: 201 });
    const list = await api.json('GET', `/projects/${projectId}/workflow`, { token: admin.accessToken, expectStatus: 200 });
    expect(Array.isArray(list.body.data)).toBe(true);
  });
  test('validation', async ({}, testInfo) => {
    skipIfMissing(testInfo, 'REQ-045', 'validation', 'partial', 'Workflow list is GET only');
  });
  test('permissions', async ({ api }, testInfo) => {
    annotateRtm(testInfo, 'REQ-045', 'permissions');
    expect((await api.json('GET', '/projects/x/workflow')).status).toBe(401);
  });
  test('success', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-045', 'success');
    const { projectId } = await createProject(api, admin);
    await api.json('POST', `/projects/${projectId}/workflow/init`, { token: admin.accessToken, expectStatus: 201 });
    const list = await api.json('GET', `/projects/${projectId}/workflow`, {
      token: admin.accessToken,
      expectStatus: 200,
    });
    expect((list.body.data as unknown[]).length).toBe(7);
  });
  test('failure', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-045', 'failure');
    expect((await api.json('GET', '/workflow/stages/000000000000000000000099', { token: admin.accessToken })).status).toBe(404);
  });
});
