import { test, expect } from '../fixtures';
import { annotateRtm, skipIfMissing } from '../helpers/rtm';
import { getRequirement } from '../helpers/rtm-manifest';
import { createProject, createSprint, createTask } from '../helpers/bootstrap';

const R012 = getRequirement('REQ-012')!;
const R013 = getRequirement('REQ-013')!;
const R014 = getRequirement('REQ-014')!;
const R015 = getRequirement('REQ-015')!;

test.describe('REQ-012 — Create Sprint', () => {
  test('UI', async ({}, testInfo) => {
    skipIfMissing(testInfo, 'REQ-012', 'ui', R012.ui, 'Sprint management UI missing');
  });
  test('API — success CRUD lifecycle', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-012', 'success');
    const { projectId } = await createProject(api, admin);
    const sprintId = await createSprint(api, admin, projectId);
    await api.json('POST', `/sprints/${sprintId}/close`, { token: admin.accessToken, expectStatus: 200 });
  });
  test('validation', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-012', 'validation');
    const { projectId } = await createProject(api, admin);
    const res = await api.json('POST', `/projects/${projectId}/sprints`, {
      token: admin.accessToken,
      body: { name: '', startDate: '2026-06-14', endDate: '2026-06-01' },
    });
    expect(res.status).toBe(400);
  });
  test('permissions', async ({ api }, testInfo) => {
    annotateRtm(testInfo, 'REQ-012', 'permissions');
    expect((await api.json('GET', '/sprints/000000000000000000000001')).status).toBe(401);
  });
  test('failure', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-012', 'failure');
    const res = await api.json('GET', '/sprints/000000000000000000000099', { token: admin.accessToken });
    expect(res.status).toBe(404);
  });
});

test.describe('REQ-013 — Move Tasks Backlog/Sprint', () => {
  test('UI', async ({}, testInfo) => {
    skipIfMissing(testInfo, 'REQ-013', 'ui', R013.ui, 'Sprint board UI missing');
  });
  test('API — assign task to sprint', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-013', 'api');
    const { projectId } = await createProject(api, admin);
    const sprintId = await createSprint(api, admin, projectId);
    const { taskId } = await createTask(api, admin, projectId);
    await api.json('PUT', `/tasks/${taskId}`, {
      token: admin.accessToken,
      body: { sprintId },
      expectStatus: 200,
    });
  });
  test('API — move back to backlog', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-013', 'success');
    const { projectId } = await createProject(api, admin);
    const sprintId = await createSprint(api, admin, projectId);
    const { taskId } = await createTask(api, admin, projectId, sprintId);
    await api.json('PUT', `/tasks/${taskId}`, {
      token: admin.accessToken,
      body: { sprintId: null },
      expectStatus: 200,
    });
  });
  test('validation', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-013', 'validation');
    const { projectId } = await createProject(api, admin);
    const { taskId } = await createTask(api, admin, projectId);
    const res = await api.json('PUT', `/tasks/${taskId}`, {
      token: admin.accessToken,
      body: { sprintId: '000000000000000000000099' },
    });
    expect(res.status).toBe(400);
  });
  test('permissions', async ({ api }, testInfo) => {
    annotateRtm(testInfo, 'REQ-013', 'permissions');
    expect((await api.json('PATCH', '/tasks/x/move', { body: { status: 'todo' } })).status).toBe(401);
  });
  test('failure', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-013', 'failure');
    const res = await api.json('PATCH', '/tasks/000000000000000000000099/move', {
      token: admin.accessToken,
      body: { status: 'in_progress', position: 0 },
    });
    expect(res.status).toBe(404);
  });
});

test.describe('REQ-014 — Sprint Board', () => {
  test('UI — kanban board', async ({}, testInfo) => {
    skipIfMissing(testInfo, 'REQ-014', 'ui', R014.ui, 'Kanban UI missing');
  });
  test('API — board columns', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-014', 'api');
    const { projectId } = await createProject(api, admin);
    const sprintId = await createSprint(api, admin, projectId);
    await createTask(api, admin, projectId, sprintId);
    const board = await api.json('GET', `/sprints/${sprintId}/board`, {
      token: admin.accessToken,
      expectStatus: 200,
    });
    expect((board.body.data as { columns: unknown[] }).columns.length).toBeGreaterThan(0);
  });
  test('validation', async ({}, testInfo) => {
    skipIfMissing(testInfo, 'REQ-014', 'validation', 'full', 'Board is GET only');
  });
  test('permissions', async ({ api }, testInfo) => {
    annotateRtm(testInfo, 'REQ-014', 'permissions');
    expect((await api.json('GET', '/sprints/000000000000000000000001/board')).status).toBe(401);
  });
  test('success — move on board', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-014', 'success');
    const { projectId } = await createProject(api, admin);
    const sprintId = await createSprint(api, admin, projectId);
    const { taskId } = await createTask(api, admin, projectId, sprintId);
    await api.json('PATCH', `/tasks/${taskId}/move`, {
      token: admin.accessToken,
      body: { status: 'in_progress', position: 0 },
      expectStatus: 200,
    });
  });
  test('failure', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-014', 'failure');
    const res = await api.json('PATCH', `/tasks/000000000000000000000099/move`, {
      token: admin.accessToken,
      body: { status: 'done', position: 0 },
    });
    expect(res.status).toBe(404);
  });
});

test.describe('REQ-015 — Burndown & Metrics', () => {
  test('UI', async ({}, testInfo) => {
    skipIfMissing(testInfo, 'REQ-015', 'ui', R015.ui, 'Sprint dashboard UI missing');
  });
  test('API — burndown and metrics', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-015', 'api');
    const { projectId } = await createProject(api, admin);
    const sprintId = await createSprint(api, admin, projectId);
    await api.json('GET', `/sprints/${sprintId}/burndown`, { token: admin.accessToken, expectStatus: 200 });
    await api.json('GET', `/sprints/${sprintId}/metrics`, { token: admin.accessToken, expectStatus: 200 });
  });
  test('validation', async ({}, testInfo) => {
    skipIfMissing(testInfo, 'REQ-015', 'validation', 'full', 'Metrics are GET only');
  });
  test('permissions', async ({ api }, testInfo) => {
    annotateRtm(testInfo, 'REQ-015', 'permissions');
    expect((await api.json('GET', '/sprints/000000000000000000000001/burndown')).status).toBe(401);
  });
  test('success', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-015', 'success');
    const { projectId } = await createProject(api, admin);
    const sprintId = await createSprint(api, admin, projectId);
    const m = await api.json('GET', `/sprints/${sprintId}/metrics`, { token: admin.accessToken, expectStatus: 200 });
    expect(m.body.data).toBeDefined();
  });
  test('failure', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-015', 'failure');
    expect(
      (await api.json('GET', '/sprints/000000000000000000000099/burndown', { token: admin.accessToken })).status,
    ).toBe(404);
  });
});
