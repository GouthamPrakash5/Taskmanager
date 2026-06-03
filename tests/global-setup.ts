import { request } from '@playwright/test';

const API_HEALTH = (process.env.PLAYWRIGHT_API_URL ?? 'http://127.0.0.1:5001/api/v1').replace(
  '/api/v1',
  '/health',
);
const WEB_BASE = process.env.PLAYWRIGHT_BASE_URL ?? 'http://127.0.0.1:5173';

async function globalSetup(): Promise<void> {
  const ctx = await request.newContext();
  try {
    const apiRes = await ctx.get(API_HEALTH, { timeout: 5000 });
    if (!apiRes.ok()) {
      console.warn(`[global-setup] API not ready at ${API_HEALTH} (${apiRes.status()})`);
      console.warn('Start backend: cd backend && npm run dev');
    }
    const webRes = await ctx.get(WEB_BASE, { timeout: 5000 });
    if (!webRes.ok()) {
      console.warn(`[global-setup] Frontend not ready at ${WEB_BASE} (${webRes.status()})`);
      console.warn('Start frontend: cd frontend && npm run dev');
    }
  } finally {
    await ctx.dispose();
  }
}

export default globalSetup;
