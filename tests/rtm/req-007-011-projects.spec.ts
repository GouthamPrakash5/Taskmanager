import { test, expect } from '../fixtures';
import { annotateRtm, skipIfMissing } from '../helpers/rtm';
import { getRequirement } from '../helpers/rtm-manifest';
import { seedAuthSession } from '../helpers/ui';
import { createProject } from '../helpers/bootstrap';
import { findRoleBySlug } from '../helpers/roles';

const R007 = getRequirement('REQ-007')!;
const R008 = getRequirement('REQ-008')!;
const R009 = getRequirement('REQ-009')!;
const R010 = getRequirement('REQ-010')!;
const R011 = getRequirement('REQ-011')!;

test.describe('REQ-007 — Create & Configure Projects', () => {
  test('UI — projects page', async ({ page, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-007', 'ui');
    await seedAuthSession(page, admin);
    await page.goto('/projects');
    await expect(page.getByRole('heading', { name: 'Projects' })).toBeVisible();
  });
  test('API — success create project', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-007', 'success');
    const ctx = await createProject(api, admin);
    expect(ctx.projectId).toBeTruthy();
  });
  test('API — validation missing name', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-007', 'validation');
    const res = await api.json('POST', '/projects', {
      token: admin.accessToken,
      body: { name: '', teamLeadId: admin.user.id },
    });
    expect(res.status).toBe(400);
  });
  test('API — permissions', async ({ api }, testInfo) => {
    annotateRtm(testInfo, 'REQ-007', 'permissions');
    expect((await api.json('GET', '/projects')).status).toBe(401);
  });
  test('API — failure invalid team lead', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-007', 'failure');
    const res = await api.json('POST', '/projects', {
      token: admin.accessToken,
      body: { name: 'Bad', teamLeadId: '000000000000000000000099' },
    });
    expect(res.status).toBe(400);
  });
});

test.describe('REQ-008 — Assign Team Members', () => {
  test('UI — project details members', async ({}, testInfo) => {
    skipIfMissing(testInfo, 'REQ-008', 'ui', R008.ui, 'Project details UI missing');
  });
  test('API — success add member', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-008', 'success');
    const { projectId } = await createProject(api, admin);
    const roles = await api.json<{ id: string; slug: string }[]>('GET', '/roles', {
      token: admin.accessToken,
      expectStatus: 200,
    });
    const memberRole = findRoleBySlug(roles.body.data as { id: string; slug: string }[], 'member');
    const email = `member.${Date.now()}@rtm.test`;
    const user = await api.json<{ id: string }>('POST', '/users', {
      token: admin.accessToken,
      body: { email, firstName: 'P', lastName: 'M', password: 'SecurePass1!', roleId: memberRole.id },
      expectStatus: 201,
    });
    await api.json('POST', `/projects/${projectId}/members`, {
      token: admin.accessToken,
      body: { userId: (user.body.data as { id: string }).id, role: 'member' },
      expectStatus: 200,
    });
  });
  test('API — failure duplicate member', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-008', 'failure');
    const { projectId } = await createProject(api, admin);
    await api.json('POST', `/projects/${projectId}/members`, {
      token: admin.accessToken,
      body: { userId: admin.user.id, role: 'member' },
    });
    const dup = await api.json('POST', `/projects/${projectId}/members`, {
      token: admin.accessToken,
      body: { userId: admin.user.id, role: 'member' },
    });
    expect(dup.status).toBe(409);
  });
  test('validation', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-008', 'validation');
    const { projectId } = await createProject(api, admin);
    const res = await api.json('POST', `/projects/${projectId}/members`, {
      token: admin.accessToken,
      body: { userId: 'invalid', role: 'member' },
    });
    expect(res.status).toBe(400);
  });
  test('permissions', async ({ api }, testInfo) => {
    annotateRtm(testInfo, 'REQ-008', 'permissions');
    expect((await api.json('POST', '/projects/x/members', { body: {} })).status).toBe(401);
  });
});

test.describe('REQ-009 — Client Project Linking', () => {
  test('UI', async ({}, testInfo) => {
    skipIfMissing(testInfo, 'REQ-009', 'ui', R009.ui, 'Client assign UI missing');
  });
  test('API — success set clientId on project', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-009', 'api');
    const { projectId } = await createProject(api, admin);
    await api.json('PUT', `/projects/${projectId}`, {
      token: admin.accessToken,
      body: { clientId: admin.user.id },
      expectStatus: 200,
    });
  });
  test('validation', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-009', 'validation');
    const { projectId } = await createProject(api, admin);
    const res = await api.json('PUT', `/projects/${projectId}`, {
      token: admin.accessToken,
      body: { clientId: '000000000000000000000099' },
    });
    expect(res.status).toBe(400);
  });
  test('permissions', async ({ api }, testInfo) => {
    annotateRtm(testInfo, 'REQ-009', 'permissions');
    expect((await api.json('PUT', '/projects/000000000000000000000001')).status).toBe(401);
  });
  test('success', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-009', 'success');
    const { projectId } = await createProject(api, admin);
    const get = await api.json('GET', `/projects/${projectId}`, {
      token: admin.accessToken,
      expectStatus: 200,
    });
    expect(get.body.data).toBeDefined();
  });
  test('failure', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-009', 'failure');
    const res = await api.json('GET', '/projects/000000000000000000000099', { token: admin.accessToken });
    expect(res.status).toBe(404);
  });
});

test.describe('REQ-010 — Project Progress', () => {
  test('UI — project dashboard', async ({}, testInfo) => {
    skipIfMissing(testInfo, 'REQ-010', 'ui', R010.ui, 'Project dashboard UI missing');
  });
  test('API — dashboard endpoint', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-010', 'api');
    const { projectId } = await createProject(api, admin);
    const dash = await api.json('GET', `/projects/${projectId}/dashboard`, {
      token: admin.accessToken,
      expectStatus: 200,
    });
    expect((dash.body.data as { metrics: unknown }).metrics).toBeDefined();
  });
  test('validation', async ({}, testInfo) => {
    skipIfMissing(testInfo, 'REQ-010', 'validation', 'partial', 'Dashboard has no body validation');
  });
  test('permissions', async ({ api }, testInfo) => {
    annotateRtm(testInfo, 'REQ-010', 'permissions');
    expect((await api.json('GET', '/projects/000000000000000000000001/dashboard')).status).toBe(401);
  });
  test('success', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-010', 'success');
    const { projectId } = await createProject(api, admin);
    await api.json('GET', `/projects/${projectId}/dashboard`, { token: admin.accessToken, expectStatus: 200 });
  });
  test('failure', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-010', 'failure');
    const res = await api.json('GET', '/projects/000000000000000000000099/dashboard', {
      token: admin.accessToken,
    });
    expect(res.status).toBe(404);
  });
});

test.describe('REQ-011 — Project Backlog', () => {
  test('UI — backlog board', async ({}, testInfo) => {
    skipIfMissing(testInfo, 'REQ-011', 'ui', R011.ui, 'Backlog board UI missing');
  });
  test('API — tasks without sprint act as backlog', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-011', 'api');
    const { projectId } = await createProject(api, admin);
    await api.json('POST', '/tasks', {
      token: admin.accessToken,
      body: { title: 'Backlog item', projectId, priority: 'low' },
      expectStatus: 201,
    });
    const list = await api.json('GET', `/tasks?projectId=${projectId}`, {
      token: admin.accessToken,
      expectStatus: 200,
    });
    expect(list.body.success).toBe(true);
  });
  test('validation', async ({}, testInfo) => {
    skipIfMissing(testInfo, 'REQ-011', 'validation', 'partial', 'No dedicated backlog API');
  });
  test('permissions', async ({ api }, testInfo) => {
    annotateRtm(testInfo, 'REQ-011', 'permissions');
    expect((await api.json('POST', '/tasks', { body: { title: 'x' } })).status).toBe(401);
  });
  test('success', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-011', 'success');
    const { projectId } = await createProject(api, admin);
    const t = await api.json('POST', '/tasks', {
      token: admin.accessToken,
      body: { title: 'Backlog', projectId, priority: 'medium' },
      expectStatus: 201,
    });
    expect(t.body.data).toBeDefined();
  });
  test('failure', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-011', 'failure');
    const res = await api.json('POST', '/tasks', {
      token: admin.accessToken,
      body: { title: '', projectId: '000000000000000000000099' },
    });
    expect(res.status).toBe(400);
  });
});
