import type { Page } from '@playwright/test';
import type { AuthSession } from './api';
import { PASSWORD_VALID } from './rtm';

const WEB_BASE = process.env.PLAYWRIGHT_BASE_URL ?? 'http://127.0.0.1:5173';

export function getWebBase(): string {
  return WEB_BASE;
}

/** Seed Zustand persist store for authenticated UI tests. */
export async function seedAuthSession(page: Page, session: AuthSession): Promise<void> {
  await page.goto(`${WEB_BASE}/login`);
  await page.evaluate(
    (payload) => {
      localStorage.setItem(
        'tm-auth',
        JSON.stringify({
          state: {
            accessToken: payload.accessToken,
            user: payload.user,
            organization: payload.organization,
          },
          version: 0,
        }),
      );
    },
    session,
  );
}

export async function loginViaUi(page: Page, email: string, password: string = PASSWORD_VALID): Promise<void> {
  await page.goto(`${WEB_BASE}/login`);
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForURL('**/dashboard');
}

export async function registerViaUi(
  page: Page,
  data: { organizationName: string; firstName: string; lastName: string; email: string; password: string },
): Promise<void> {
  await page.goto(`${WEB_BASE}/register`);
  await page.getByLabel('Organization name').fill(data.organizationName);
  await page.getByLabel('First name').fill(data.firstName);
  await page.getByLabel('Last name').fill(data.lastName);
  await page.getByLabel('Email').fill(data.email);
  await page.getByLabel('Password').fill(data.password);
  await page.getByRole('button', { name: 'Register' }).click();
  await page.waitForURL('**/dashboard', { timeout: 15000 });
}
