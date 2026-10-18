import { defineConfig, devices } from '@playwright/test';

const port = 4330;

export default defineConfig({
  testDir: 'tests',
  // Tests share one preview server and the chat's sessionStorage per context;
  // keep them in order so failures read cleanly.
  workers: 1,
  use: {
    baseURL: `http://localhost:${port}`,
    ...devices['Desktop Chrome'],
  },
  webServer: {
    // `--ignore-lock` lets this run beside a dev server, which Astro 7
    // otherwise refuses with a "server already running" lock.
    command: `astro preview --port ${port} --ignore-lock`,
    url: `http://localhost:${port}/`,
    reuseExistingServer: false,
  },
});
