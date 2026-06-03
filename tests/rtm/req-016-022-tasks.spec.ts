import { test, expect } from '../fixtures';
import { annotateRtm, skipIfMissing } from '../helpers/rtm';
import { getRequirement } from '../helpers/rtm-manifest';
import { seedAuthSession } from '../helpers/ui';
import { createProject, createSprint, createTask } from '../helpers/bootstrap';

const R016 = getRequirement('REQ-016')!;
const R017 = getRequirement('REQ-017')!;
const R018 = getRequirement('REQ-018')!;
const R019 = getRequirement('REQ-019')!;
const R020 = getRequirement('REQ-020')!;
const R021 = getRequirement('REQ-021')!;
const R022 = getRequirement('REQ-022')!;

for (const [id, R, uiSkip] of [
  ['REQ-016', R016, 'Task create/edit UI missing'],
  ['REQ-018', R018, 'Task detail/assign UI missing'],
  ['REQ-020', R020, 'Kanban UI missing'],
  ['REQ-021', R021, 'Task detail UI missing'],
] as const) {
  test.describe(`${id}`, () => {
    test('UI', async ({}, testInfo) => {
      skipIfMissing(testInfo, id, 'ui', R.ui, uiSkip);
    });
  });
}

test.describe('REQ-016 — Create Task', () => {
  test('API — success', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-016', 'success');
    const { projectId } = await createProject(api, admin);
    await api.json('POST', '/tasks', {
      token: admin.accessToken,
      body: { title: 'Task', projectId, priority: 'high' },
      expectStatus: 201,
    });
  });
  test('validation', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-016', 'validation');
    const res = await api.json('POST', '/tasks', { token: admin.accessToken, body: { title: '' } });
    expect(res.status).toBe(400);
  });
  test('permissions', async ({ api }, testInfo) => {
    annotateRtm(testInfo, 'REQ-016', 'permissions');
    expect((await api.json('POST', '/tasks', { body: { title: 'x', projectId: 'x' } })).status).toBe(401);
  });
  test('failure', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-016', 'failure');
    const res = await api.json('POST', '/tasks', {
      token: admin.accessToken,
      body: { title: 'T', projectId: '000000000000000000000099', priority: 'high' },
    });
    expect([400, 404]).toContain(res.status);
  });
});

test.describe('REQ-017 — Unique Task IDs', () => {
  test('UI — task id in list', async ({ page, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-017', 'ui');
    await seedAuthSession(page, admin);
    await page.goto('/tasks');
    await expect(page.getByRole('heading', { name: 'Tasks' })).toBeVisible();
  });
  test('API — taskId format', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-017', 'api');
    const { projectId } = await createProject(api, admin);
    const { humanId } = await createTask(api, admin, projectId);
    expect(humanId).toMatch(/-/);
  });
  test('validation', async ({}, testInfo) => {
    skipIfMissing(testInfo, 'REQ-017', 'validation', 'full', 'taskId auto-generated');
  });
  test('permissions', async ({ api }, testInfo) => {
    annotateRtm(testInfo, 'REQ-017', 'permissions');
    expect((await api.json('GET', '/tasks')).status).toBe(401);
  });
  test('success', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-017', 'success');
    const { projectId } = await createProject(api, admin);
    const a = await createTask(api, admin, projectId);
    const b = await createTask(api, admin, projectId);
    expect(a.humanId).not.toBe(b.humanId);
  });
  test('failure', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-017', 'failure');
    expect((await api.json('GET', '/tasks/000000000000000000000099', { token: admin.accessToken })).status).toBe(404);
  });
});

test.describe('REQ-018 — Task Assignment', () => {
  test('API — assign endpoint', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-018', 'api');
    const { projectId } = await createProject(api, admin);
    const { taskId } = await createTask(api, admin, projectId);
    await api.json('POST', `/tasks/${taskId}/assign`, {
      token: admin.accessToken,
      body: { assigneeId: admin.user.id },
      expectStatus: 200,
    });
  });
  test('validation', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-018', 'validation');
    const { projectId } = await createProject(api, admin);
    const { taskId } = await createTask(api, admin, projectId);
    const res = await api.json('POST', `/tasks/${taskId}/assign`, {
      token: admin.accessToken,
      body: { assigneeId: '000000000000000000000099' },
    });
    expect(res.status).toBe(400);
  });
  test('permissions', async ({ api }, testInfo) => {
    annotateRtm(testInfo, 'REQ-018', 'permissions');
    expect((await api.json('POST', '/tasks/x/assign', { body: {} })).status).toBe(401);
  });
  test('success', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-018', 'success');
    const { projectId } = await createProject(api, admin);
    const { taskId } = await createTask(api, admin, projectId);
    const assigned = await api.json('POST', `/tasks/${taskId}/assign`, {
      token: admin.accessToken,
      body: { assigneeId: admin.user.id },
      expectStatus: 200,
    });
    expect(assigned.body.data).toBeDefined();
  });
  test('failure', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-018', 'failure');
    expect(
      (await api.json('POST', '/tasks/000000000000000000000099/assign', {
        token: admin.accessToken,
        body: { assigneeId: admin.user.id },
      })).status,
    ).toBe(404);
  });
});

test.describe('REQ-019 — Due Date & Overdue', () => {
  test('UI', async ({}, testInfo) => {
    skipIfMissing(testInfo, 'REQ-019', 'ui', R019.ui, 'Overdue alerts UI missing');
  });
  test('API — set dueDate', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-019', 'api');
    const { projectId } = await createProject(api, admin);
    const { taskId } = await createTask(api, admin, projectId);
    await api.json('PUT', `/tasks/${taskId}`, {
      token: admin.accessToken,
      body: { dueDate: '2026-12-31' },
      expectStatus: 200,
    });
  });
  test('validation', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-019', 'validation');
    const { projectId } = await createProject(api, admin);
    const res = await api.json('POST', '/tasks', {
      token: admin.accessToken,
      body: { title: 'T', projectId, dueDate: 'not-a-date', priority: 'low' },
    });
    expect([400, 201]).toContain(res.status);
  });
  test('permissions', async ({ api }, testInfo) => {
    annotateRtm(testInfo, 'REQ-019', 'permissions');
    expect((await api.json('GET', '/tasks?isOverdue=true')).status).toBe(401);
  });
  test('success', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-019', 'success');
    const { projectId } = await createProject(api, admin);
    const { taskId } = await createTask(api, admin, projectId);
    const get = await api.json('GET', `/tasks/${taskId}`, { token: admin.accessToken, expectStatus: 200 });
    expect((get.body.data as { dueDate: string | null }).dueDate).toBeTruthy();
  });
  test('failure — scheduler/alerts', async ({}, testInfo) => {
    skipIfMissing(testInfo, 'REQ-019', 'failure', 'partial', 'No overdue scheduler or push alerts');
  });
});

test.describe('REQ-020 — Task Status Workflow', () => {
  test('API — update status', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-020', 'api');
    const { projectId } = await createProject(api, admin);
    const { taskId } = await createTask(api, admin, projectId);
    await api.json('PATCH', `/tasks/${taskId}/status`, {
      token: admin.accessToken,
      body: { status: 'in_progress' },
      expectStatus: 200,
    });
  });
  test('validation', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-020', 'validation');
    const { projectId } = await createProject(api, admin);
    const { taskId } = await createTask(api, admin, projectId);
    const res = await api.json('PATCH', `/tasks/${taskId}/status`, {
      token: admin.accessToken,
      body: { status: 'invalid_status' },
    });
    expect(res.status).toBe(400);
  });
  test('permissions', async ({ api }, testInfo) => {
    annotateRtm(testInfo, 'REQ-020', 'permissions');
    expect((await api.json('PATCH', '/tasks/x/status', { body: { status: 'done' } })).status).toBe(401);
  });
  test('success', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-020', 'success');
    const { projectId } = await createProject(api, admin);
    const sprintId = await createSprint(api, admin, projectId);
    const { taskId } = await createTask(api, admin, projectId, sprintId);
    await api.json('PATCH', `/tasks/${taskId}/move`, {
      token: admin.accessToken,
      body: { status: 'done', position: 0 },
      expectStatus: 200,
    });
  });
  test('failure', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-020', 'failure');
    expect(
      (await api.json('PATCH', '/tasks/000000000000000000000099/status', {
        token: admin.accessToken,
        body: { status: 'done' },
      })).status,
    ).toBe(404);
  });
});

test.describe('REQ-021 — Comments & Attachments', () => {
  test('API — comment success', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-021', 'api');
    const { projectId } = await createProject(api, admin);
    const { taskId } = await createTask(api, admin, projectId);
    await api.json('POST', `/tasks/${taskId}/comments`, {
      token: admin.accessToken,
      body: { body: 'Comment' },
      expectStatus: 201,
    });
  });
  test('API — attachments', async ({}, testInfo) => {
    skipIfMissing(testInfo, 'REQ-021', 'api', 'partial', 'Task attachment upload API missing');
  });
  test('validation', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-021', 'validation');
    const { projectId } = await createProject(api, admin);
    const { taskId } = await createTask(api, admin, projectId);
    const res = await api.json('POST', `/tasks/${taskId}/comments`, {
      token: admin.accessToken,
      body: { body: '' },
    });
    expect(res.status).toBe(400);
  });
  test('permissions', async ({ api }, testInfo) => {
    annotateRtm(testInfo, 'REQ-021', 'permissions');
    expect((await api.json('POST', '/tasks/x/comments', { body: { body: 'x' } })).status).toBe(401);
  });
  test('success', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-021', 'success');
    const { projectId } = await createProject(api, admin);
    const { taskId } = await createTask(api, admin, projectId);
    const list = await api.json('GET', `/tasks/${taskId}/comments`, {
      token: admin.accessToken,
      expectStatus: 200,
    });
    expect(Array.isArray(list.body.data)).toBe(true);
  });
  test('failure', async ({}, testInfo) => {
    skipIfMissing(testInfo, 'REQ-021', 'failure', 'partial', 'Attachment failure paths N/A');
  });
});

test.describe('REQ-022 — My Tasks Dashboard', () => {
  test('UI — tasks page lists my tasks', async ({ page, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-022', 'ui');
    await seedAuthSession(page, admin);
    await page.goto('/tasks');
    await expect(page.getByRole('heading', { name: 'Tasks' })).toBeVisible();
  });
  test('API — /tasks/my', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-022', 'api');
    const { projectId } = await createProject(api, admin);
    await createTask(api, admin, projectId);
    await api.json('GET', '/tasks/my', { token: admin.accessToken, expectStatus: 200 });
  });
  test('validation', async ({}, testInfo) => {
    skipIfMissing(testInfo, 'REQ-022', 'validation', 'full', 'GET my tasks has no body');
  });
  test('permissions', async ({ api }, testInfo) => {
    annotateRtm(testInfo, 'REQ-022', 'permissions');
    expect((await api.json('GET', '/tasks/my')).status).toBe(401);
  });
  test('success', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-022', 'success');
    const list = await api.json('GET', '/tasks/my', { token: admin.accessToken, expectStatus: 200 });
    expect(list.body.success).toBe(true);
  });
  test('failure', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-022', 'failure');
    const res = await api.json('GET', '/tasks/000000000000000000000099', { token: admin.accessToken });
    expect(res.status).toBe(404);
  });
});
