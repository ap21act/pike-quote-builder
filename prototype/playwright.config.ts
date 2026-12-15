import { defineConfig, devices } from '@playwright/test';

// Browser tests for the Configure quote screen and the public demo. Each test gets a fresh browser
// context, so it starts from the data in data/ (nothing saved in localStorage).
//
// By default the tests start their own dev server. Set PLAYWRIGHT_BASE_URL to run the same tests
// against a deployed copy instead, such as the live demo (spec 0001, AC-2). That is safe: each
// test's changes stay in its own browser, and "today" comes from data/settings.json, not the clock.
const PORT = 3123;
const deployedUrl = process.env.PLAYWRIGHT_BASE_URL?.replace(/\/$/, '') || undefined;

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 60_000,
  fullyParallel: true,
  // In CI (GitHub sets CI=true) one retry stops a single network hiccup blocking a deploy; a test that
  // only passes on its retry is reported as flaky. Locally a failure fails at once.
  retries: process.env.CI ? 1 : 0,
  reporter: [['list']],
  use: {
    baseURL: deployedUrl ?? `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 1000 } } }],
  webServer: deployedUrl
    ? undefined
    : {
        command: `npx next dev -p ${PORT}`,
        url: `http://localhost:${PORT}`,
        reuseExistingServer: !process.env.CI,
        timeout: 180_000,
      },
});
