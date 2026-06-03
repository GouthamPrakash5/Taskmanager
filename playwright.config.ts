import { defineConfig, devices } from '@playwright/test';

const WEB_BASE = process.env.PLAYWRIGHT_BASE_URL ?? 'http://127.0.0.1:5173';
const API_BASE = process.env.PLAYWRIGHT_API_URL ?? 'http://127.0.0.1:5001/api/v1';

export default defineConfig({
  testDir: './tests/rtm',
  globalSetup: './tests/global-setup.ts',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  outputDir: 'test-results',
  reporter: [
    ['list'],
    ['html', { open: 'never', outputFolder: 'playwright-report' }],
    ['json', { outputFile: 'test-results/playwright-report.json' }],
    ['junit', { outputFile: 'test-results/junit.xml' }],
    ['./tests/reporters/rtm-coverage-reporter.ts'],
  ],
  use: {
    baseURL: WEB_BASE,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: process.env.PLAYWRIGHT_SKIP_SERVERS
    ? undefined
    : [
        {
          command: 'cd backend && npm run dev',
          url: `${API_BASE.replace('/api/v1', '')}/health`,
          reuseExistingServer: !process.env.CI,
          timeout: 120_000,
        },
        {
          command: 'cd frontend && npm run dev',
          url: WEB_BASE,
          reuseExistingServer: !process.env.CI,
          timeout: 120_000,
        },
      ],
});
