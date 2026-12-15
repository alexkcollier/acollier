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
    // The built site, with the chat function giving canned replies.
    command: `node astro/scripts/functions-server.mts --static=astro/dist --port=${port}`,
    cwd: '..',
    env: { LOCAL_LLM_PROVIDER: 'mock' },
    url: `http://localhost:${port}/`,
    reuseExistingServer: false,
  },
});
