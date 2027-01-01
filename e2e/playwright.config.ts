import { defineConfig, devices } from '@playwright/test';

const port = 8095;

export default defineConfig({
  testDir: 'tests',
  // the tests share one server and build on what the setup created
  workers: 1,
  forbidOnly: !!process.env.CI,
  reporter: 'list',
  use: { baseURL: `http://localhost:${port}`, trace: 'retain-on-failure' },
  projects: [
    { name: 'setup', testMatch: 'setup.ts' },
    {
      name: 'chromium',
      dependencies: ['setup'],
      use: { ...devices['Desktop Chrome'], storageState: 'admin-session.json' },
    },
  ],
  webServer: {
    command: 'node serve.mjs',
    url: `http://localhost:${port}/api/v1/health`,
    env: { PORT: String(port) },
    // pulling the database image on a fresh machine takes a while
    timeout: 180_000,
    gracefulShutdown: { signal: 'SIGTERM', timeout: 10_000 },
  },
});
