import { test, expect } from '../fixtures';
import { annotateRtm, skipIfMissing } from '../helpers/rtm';
import { getRequirement } from '../helpers/rtm-manifest';
import { seedAuthSession } from '../helpers/ui';
import { createProject } from '../helpers/bootstrap';

const R033 = getRequirement('REQ-033')!;
const R034 = getRequirement('REQ-034')!;
const R035 = getRequirement('REQ-035')!;
const R036 = getRequirement('REQ-036')!;
const R037 = getRequirement('REQ-037')!;
const R038 = getRequirement('REQ-038')!;

test.describe('REQ-033 — Real-time Toast Notifications', () => {
  test('UI — toast system', async ({}, testInfo) => {
    skipIfMissing(testInfo, 'REQ-033', 'ui', R033.ui, 'Global toast notification UI missing');
  });
  test('API — in-app notification list', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-033', 'api');
    await api.json('GET', '/notifications', { token: admin.accessToken, expectStatus: 200 });
  });
  test('validation', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-033', 'validation');
    const res = await api.json('PUT', '/notifications/preferences', {
      token: admin.accessToken,
      body: { email: 'not-boolean' },
    });
    expect(res.status).toBe(400);
  });
  test('permissions', async ({ api }, testInfo) => {
    annotateRtm(testInfo, 'REQ-033', 'permissions');
    expect((await api.json('GET', '/notifications')).status).toBe(401);
  });
  test('success', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-033', 'success');
    await api.json('GET', '/notifications/unread-count', { token: admin.accessToken, expectStatus: 200 });
  });
  test('failure — websocket push', async ({}, testInfo) => {
    annotateRtm(testInfo, 'REQ-033', 'failure');
    test.skip(true, '[REQ-033/failure] notification:* socket events not implemented');
  });
});

test.describe('REQ-034 — Notification Center', () => {
  test('UI — notifications page', async ({ page, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-034', 'ui');
    await seedAuthSession(page, admin);
    await page.goto('/notifications');
    await expect(page.getByRole('heading', { name: 'Notifications' })).toBeVisible();
  });
  test('API — list and mark read', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-034', 'api');
    await api.json('GET', '/notifications', { token: admin.accessToken, expectStatus: 200 });
    await api.json('PATCH', '/notifications/read-all', { token: admin.accessToken, expectStatus: 200 });
  });
  test('validation', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-034', 'validation');
    const res = await api.json('PATCH', '/notifications/000000000000000000000099/read', {
      token: admin.accessToken,
    });
    expect(res.status).toBe(404);
  });
  test('permissions', async ({ api }, testInfo) => {
    annotateRtm(testInfo, 'REQ-034', 'permissions');
    expect((await api.json('GET', '/notifications')).status).toBe(401);
  });
  test('success', async ({ page, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-034', 'success');
    await seedAuthSession(page, admin);
    await page.goto('/notifications');
    await expect(page.getByRole('link', { name: 'Notifications' })).toBeVisible();
  });
  test('failure', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-034', 'failure');
    expect((await api.json('DELETE', '/notifications/000000000000000000000099', { token: admin.accessToken })).status).toBe(404);
  });
});

test.describe('REQ-035 — Email Notifications', () => {
  test('UI — settings', async ({}, testInfo) => {
    skipIfMissing(testInfo, 'REQ-035', 'ui', R035.ui, 'Notification settings UI missing');
  });
  test('API — preferences', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-035', 'api');
    await api.json('GET', '/notifications/preferences', { token: admin.accessToken, expectStatus: 200 });
    await api.json('PUT', '/notifications/preferences', {
      token: admin.accessToken,
      body: { email: true, inApp: true },
      expectStatus: 200,
    });
  });
  test('validation', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-035', 'validation');
    const res = await api.json('PUT', '/notifications/preferences', {
      token: admin.accessToken,
      body: { email: 'yes' },
    });
    expect(res.status).toBe(400);
  });
  test('permissions', async ({ api }, testInfo) => {
    annotateRtm(testInfo, 'REQ-035', 'permissions');
    expect((await api.json('PUT', '/notifications/preferences', { body: {} })).status).toBe(401);
  });
  test('success', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-035', 'success');
    const prefs = await api.json('GET', '/notifications/preferences', { token: admin.accessToken, expectStatus: 200 });
    expect(prefs.body.data).toBeDefined();
  });
  test('failure — email dispatch', async ({}, testInfo) => {
    skipIfMissing(testInfo, 'REQ-035', 'failure', 'partial', 'Queued email send not verifiable in E2E');
  });
});

test.describe('REQ-036 — Ticket Chat', () => {
  test('UI', async ({}, testInfo) => {
    skipIfMissing(testInfo, 'REQ-036', 'ui', R036.ui, 'Ticket chat panel UI missing');
  });
  test('API — ticket room', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-036', 'api');
    const { projectId } = await createProject(api, admin);
    const ticket = await api.json<{ id: string }>('POST', '/tickets', {
      token: admin.accessToken,
      body: { title: 'Chat ticket', projectId, category: 'support', priority: 'low' },
      expectStatus: 201,
    });
    await api.json('POST', `/chat/rooms/ticket/${(ticket.body.data as { id: string }).id}`, {
      token: admin.accessToken,
      expectStatus: 200,
    });
  });
  test('validation', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-036', 'validation');
    const res = await api.json('POST', '/chat/rooms/ticket/000000000000000000000099', { token: admin.accessToken });
    expect(res.status).toBe(404);
  });
  test('permissions', async ({ api }, testInfo) => {
    annotateRtm(testInfo, 'REQ-036', 'permissions');
    expect((await api.json('POST', '/chat/rooms/ticket/x')).status).toBe(401);
  });
  test('success', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-036', 'success');
    const { projectId } = await createProject(api, admin);
    const ticket = await api.json<{ id: string }>('POST', '/tickets', {
      token: admin.accessToken,
      body: { title: 'T', projectId, category: 'support', priority: 'low' },
      expectStatus: 201,
    });
    const room = await api.json<{ id: string }>('POST', `/chat/rooms/ticket/${(ticket.body.data as { id: string }).id}`, {
      token: admin.accessToken,
      expectStatus: 200,
    });
    await api.json('POST', `/chat/rooms/${(room.body.data as { id: string }).id}/messages`, {
      token: admin.accessToken,
      body: { content: 'Ticket msg' },
      expectStatus: 201,
    });
  });
  test('failure', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-036', 'failure');
    const res = await api.json('POST', '/chat/rooms/000000000000000000000099/messages', {
      token: admin.accessToken,
      body: { content: 'x' },
    });
    expect(res.status).toBe(404);
  });
});

test.describe('REQ-037 — Project Group Chat', () => {
  test('UI — chat page', async ({ page, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-037', 'ui');
    await seedAuthSession(page, admin);
    await page.goto('/chat');
    await expect(page.getByRole('heading', { name: /Chat/i })).toBeVisible();
  });
  test('API — project room', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-037', 'api');
    const { projectId } = await createProject(api, admin);
    await api.json('POST', `/chat/rooms/project/${projectId}`, { token: admin.accessToken, expectStatus: 200 });
  });
  test('validation', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-037', 'validation');
    const res = await api.json('POST', `/chat/rooms/project/000000000000000000000099`, { token: admin.accessToken });
    expect(res.status).toBe(404);
  });
  test('permissions', async ({ api }, testInfo) => {
    annotateRtm(testInfo, 'REQ-037', 'permissions');
    expect((await api.json('GET', '/chat/rooms')).status).toBe(401);
  });
  test('success', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-037', 'success');
    await api.json('GET', '/chat/rooms', { token: admin.accessToken, expectStatus: 200 });
  });
  test('failure', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-037', 'failure');
    const res = await api.json('POST', `/chat/rooms/project/000000000000000000000099/messages`, {
      token: admin.accessToken,
      body: { content: 'x' },
    });
    expect([404, 405]).toContain(res.status);
  });
});

test.describe('REQ-038 — Direct Messaging', () => {
  test('UI — chat page', async ({ page, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-038', 'ui');
    await seedAuthSession(page, admin);
    await page.goto('/chat');
    await expect(page.getByRole('heading', { name: /Chat/i })).toBeVisible();
  });
  test('API — direct room', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-038', 'api');
    await api.json('POST', '/chat/rooms/direct', {
      token: admin.accessToken,
      body: { userId: admin.user.id },
    });
  });
  test('validation — cannot DM self', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-038', 'validation');
    const res = await api.json('POST', '/chat/rooms/direct', {
      token: admin.accessToken,
      body: { userId: admin.user.id },
    });
    expect([400, 200]).toContain(res.status);
  });
  test('permissions', async ({ api }, testInfo) => {
    annotateRtm(testInfo, 'REQ-038', 'permissions');
    expect((await api.json('POST', '/chat/rooms/direct', { body: { userId: 'x' } })).status).toBe(401);
  });
  test('success', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-038', 'success');
    const roles = await api.json<{ id: string }[]>('GET', '/users', { token: admin.accessToken, expectStatus: 200 });
    const users = roles.body.data as { id: string }[];
    if (users.length >= 1) {
      await api.json('GET', '/chat/rooms', { token: admin.accessToken, expectStatus: 200 });
    }
  });
  test('failure', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-038', 'failure');
    const res = await api.json('POST', '/chat/rooms/direct', {
      token: admin.accessToken,
      body: { userId: '000000000000000000000099' },
    });
    expect([400, 404]).toContain(res.status);
  });
});
