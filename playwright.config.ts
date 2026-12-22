import { defineConfig } from '@playwright/test';

const port = 4173;

export default defineConfig({
  testDir: 'tests/e2e',
  forbidOnly: Boolean(process.env.CI),
  reporter: 'list',
  use: { browserName: 'chromium' },
  projects: [
    // The file itself, opened from disk, as a user would after downloading it.
    { name: 'file', metadata: { target: 'file' } },
    // The same file behind a static server, as on GitHub Pages later.
    { name: 'served', metadata: { target: `http://127.0.0.1:${port}/` } },
  ],
  webServer: {
    command: 'node scripts/serve.mjs',
    url: `http://127.0.0.1:${port}/`,
    env: { PORT: String(port) },
    reuseExistingServer: false,
  },
});
