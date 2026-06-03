import { test, expect } from '../fixtures';
import { annotateRtm, skipIfMissing } from '../helpers/rtm';
import { getRequirement } from '../helpers/rtm-manifest';
import { seedAuthSession } from '../helpers/ui';

const R028 = getRequirement('REQ-028')!;
const R029 = getRequirement('REQ-029')!;
const R030 = getRequirement('REQ-030')!;
const R031 = getRequirement('REQ-031')!;
const R032 = getRequirement('REQ-032')!;

test.describe('REQ-028 — Attendance', () => {
  test('UI — HR attendance', async ({ page, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-028', 'ui');
    await seedAuthSession(page, admin);
    await page.goto('/hr');
    await expect(page.getByRole('heading', { name: 'HR' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Check in' })).toBeVisible();
  });
  test('API — check-in/out', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-028', 'api');
    await api.json('POST', '/attendance/check-in', { token: admin.accessToken, body: {}, expectStatus: 201 });
    await api.json('POST', '/attendance/check-out', { token: admin.accessToken, expectStatus: 200 });
  });
  test('validation', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-028', 'validation');
    await api.json('POST', '/attendance/check-in', { token: admin.accessToken, body: {}, expectStatus: 201 });
    const dup = await api.json('POST', '/attendance/check-in', { token: admin.accessToken, body: {} });
    expect([400, 409]).toContain(dup.status);
  });
  test('permissions', async ({ api }, testInfo) => {
    annotateRtm(testInfo, 'REQ-028', 'permissions');
    expect((await api.json('POST', '/attendance/check-in', { body: {} })).status).toBe(401);
  });
  test('success', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-028', 'success');
    const today = await api.json('GET', '/attendance/today', { token: admin.accessToken, expectStatus: 200 });
    expect(today.body.data).toBeDefined();
  });
  test('failure', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-028', 'failure');
    await api.json('POST', '/attendance/check-out', { token: admin.accessToken });
    const res = await api.json('POST', '/attendance/check-out', { token: admin.accessToken });
    expect([400, 404]).toContain(res.status);
  });
});

test.describe('REQ-029 — Leave Management', () => {
  test('UI — leave balance only', async ({ page, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-029', 'ui');
    await seedAuthSession(page, admin);
    await page.goto('/hr');
    await expect(page.getByText(/Leave balance/i)).toBeVisible();
  });
  test('UI — apply/approve', async ({}, testInfo) => {
    skipIfMissing(testInfo, 'REQ-029', 'ui', 'partial', 'Leave apply/approve UI missing');
  });
  test('API — request and approve', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-029', 'api');
    const leave = await api.json<{ id: string }>('POST', '/leaves', {
      token: admin.accessToken,
      body: { type: 'annual', startDate: '2026-08-01', endDate: '2026-08-03', reason: 'Trip' },
      expectStatus: 201,
    });
    await api.json('POST', `/leaves/${(leave.body.data as { id: string }).id}/approve`, {
      token: admin.accessToken,
      expectStatus: 200,
    });
  });
  test('validation', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-029', 'validation');
    const res = await api.json('POST', '/leaves', {
      token: admin.accessToken,
      body: { type: 'annual', startDate: '2026-09-05', endDate: '2026-09-01', reason: 'Bad' },
    });
    expect(res.status).toBe(400);
  });
  test('permissions', async ({ api }, testInfo) => {
    annotateRtm(testInfo, 'REQ-029', 'permissions');
    expect((await api.json('GET', '/leaves')).status).toBe(401);
  });
  test('success', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-029', 'success');
    await api.json('GET', '/leaves/balance', { token: admin.accessToken, expectStatus: 200 });
  });
  test('failure', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-029', 'failure');
    expect((await api.json('POST', '/leaves/000000000000000000000099/approve', { token: admin.accessToken })).status).toBe(404);
  });
});

test.describe('REQ-030 — Offer Letters', () => {
  for (const dim of ['ui', 'api', 'validation', 'permissions', 'success', 'failure'] as const) {
    test(dim, async ({}, testInfo) => {
      skipIfMissing(testInfo, 'REQ-030', dim, R030.api, 'Offer letter module not implemented');
    });
  }
});

test.describe('REQ-031 — Salary Slips', () => {
  test('UI', async ({}, testInfo) => {
    skipIfMissing(testInfo, 'REQ-031', 'ui', R031.ui, 'Salary slip UI missing');
  });
  test('API — generate slip', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-031', 'api');
    await api.json('POST', '/salary/components', {
      token: admin.accessToken,
      body: {
        userId: admin.user.id,
        effectiveFrom: '2026-01-01',
        components: {
          basic: 5000,
          hra: 2000,
          allowances: [{ name: 'Transport', amount: 500 }],
          deductions: [{ name: 'Tax', amount: 800 }],
        },
      },
      expectStatus: 201,
    });
    await api.json('POST', `/salary/slips/generate/${admin.user.id}`, {
      token: admin.accessToken,
      body: { month: 6, year: 2026 },
      expectStatus: 201,
    });
  });
  test('validation', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-031', 'validation');
    const res = await api.json('POST', `/salary/slips/generate/${admin.user.id}`, {
      token: admin.accessToken,
      body: { month: 13, year: 2026 },
    });
    expect(res.status).toBe(400);
  });
  test('permissions', async ({ api }, testInfo) => {
    annotateRtm(testInfo, 'REQ-031', 'permissions');
    expect((await api.json('POST', '/salary/slips/generate', { body: {} })).status).toBe(401);
  });
  test('success', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-031', 'success');
    const slips = await api.json('GET', '/salary/slips', { token: admin.accessToken, expectStatus: 200 });
    expect(slips.body.success).toBe(true);
  });
  test('failure', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-031', 'failure');
    expect(
      (await api.json('GET', '/salary/slips/000000000000000000000099', { token: admin.accessToken })).status,
    ).toBe(404);
  });
});

test.describe('REQ-032 — Employee Profile', () => {
  test('UI', async ({}, testInfo) => {
    skipIfMissing(testInfo, 'REQ-032', 'ui', R032.ui, 'Employee profile UI missing');
  });
  test('API — profile get/update', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-032', 'api');
    await api.json('GET', `/users/${admin.user.id}/profile`, { token: admin.accessToken, expectStatus: 200 });
    await api.json('PUT', `/users/${admin.user.id}/profile`, {
      token: admin.accessToken,
      body: { jobTitle: 'Engineer' },
      expectStatus: 200,
    });
  });
  test('validation', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-032', 'validation');
    const res = await api.json('GET', '/users/not-an-id/profile', { token: admin.accessToken });
    expect(res.status).toBe(400);
  });
  test('permissions', async ({ api }, testInfo) => {
    annotateRtm(testInfo, 'REQ-032', 'permissions');
    expect((await api.json('GET', '/users/x/profile')).status).toBe(401);
  });
  test('success', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-032', 'success');
    const p = await api.json('GET', `/users/${admin.user.id}/profile`, {
      token: admin.accessToken,
      expectStatus: 200,
    });
    expect(p.body.data).toBeDefined();
  });
  test('failure', async ({ api, admin }, testInfo) => {
    annotateRtm(testInfo, 'REQ-032', 'failure');
    expect((await api.json('GET', '/users/000000000000000000000099/profile', { token: admin.accessToken })).status).toBe(404);
  });
});
