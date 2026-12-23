import { defineConfig } from '@playwright/test';

const port = 4173;
const local = `http://127.0.0.1:${port}/`;
/** Set C_LAUNCHER_URL to run the same tests on a published page. */
const published = process.env.C_LAUNCHER_URL;

export default defineConfig({
  testDir: 'tests/e2e',
  forbidOnly: Boolean(process.env.CI),
  // On CI, failures also become annotations on the run, readable without its log.
  reporter: process.env.CI ? [['list'], ['github']] : 'list',
  use: { browserName: 'chromium' },
  projects: published
    ? [{ name: 'published', metadata: { target: published } }]
    : [
        // The file itself, opened from disk, as a user would after downloading it.
        { name: 'file', metadata: { target: 'file' } },
        // The same file behind a static server, as on GitHub Pages.
        { name: 'served', metadata: { target: local } },
      ],
  ...(published
    ? {}
    : {
        webServer: {
          command: 'node scripts/serve.mjs',
          url: local,
          env: { PORT: String(port) },
          reuseExistingServer: false,
        },
      }),
});
