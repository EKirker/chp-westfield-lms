import { defineConfig, devices } from '@playwright/test';

/**
 * End-to-end tests run against the production build.
 *   npm run test:e2e                  mock data (default)
 *   E2E_API=http (see CI)             the real API + MySQL; runs only tests tagged @connected
 */
const connected = process.env.E2E_API === 'http';
const reuse = !process.env.CI;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: !connected, // connected tests share one database
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  grep: connected ? /@connected/ : undefined,
  grepInvert: connected ? undefined : /@connected/,
  use: {
    baseURL: 'http://localhost:4173',
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } }],
  webServer: [
    ...(connected
      ? [
          {
            command: 'npm run start -w @lms/api',
            cwd: '../..',
            url: 'http://localhost:4000/api/health',
            reuseExistingServer: reuse,
          },
        ]
      : []),
    { command: 'npx vite preview --port 4173 --strictPort', url: 'http://localhost:4173', reuseExistingServer: reuse },
  ],
});
