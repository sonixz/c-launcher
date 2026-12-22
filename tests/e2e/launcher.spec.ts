import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { expect, test as base, type Page } from '@playwright/test';
import type { AxeResults } from 'axe-core';

const axePath = createRequire(import.meta.url).resolve('axe-core/axe.min.js');
const fileUrl = pathToFileURL('dist/c-launcher.html').href;

/** Opens the page and fails the test on any request, script error or CSP violation. */
const test = base.extend<{ app: Page }>({
  app: async ({ page, context }, use, info) => {
    const target = String(info.project.metadata.target);
    const url = target === 'file' ? fileUrl : target;
    const unexpected: string[] = [];
    page.on('request', (request) => {
      if (request.url() !== url && !request.url().startsWith('blob:')) {
        unexpected.push(request.url());
      }
    });
    page.on('pageerror', (error) => unexpected.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') unexpected.push(message.text());
    });
    if (target === 'file') await context.setOffline(true);
    await page.goto(url);
    await use(page);
    expect(unexpected).toEqual([]);
  },
});

const command = (page: Page) => page.locator('#command');
const json = (page: Page) => page.locator('#json');

async function downloaded(page: Page, button: string): Promise<{ name: string; text: string }> {
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: button }).click(),
  ]);
  return { name: download.suggestedFilename(), text: readFileSync(await download.path(), 'utf8') };
}

test('choose a mode, read the command, copy it', async ({ app }) => {
  await expect(command(app)).toHaveText('claude --permission-mode default');
  await app.getByRole('radio', { name: /^Plan/ }).check();
  await expect(command(app)).toHaveText('claude --permission-mode plan');
  await expect(json(app)).toContainText('"defaultMode": "plan"');

  await app.getByRole('button', { name: 'Copy command' }).click();
  await expect(app.getByRole('status')).toHaveText('Command copied.');
  // Paste it back through the keyboard, as a user would.
  await app.getByLabel('Your Claude Code version').focus();
  await app.keyboard.press('ControlOrMeta+V');
  await expect(app.getByLabel('Your Claude Code version')).toHaveValue(
    'claude --permission-mode plan',
  );
});

test('every field ends up in the command and the JSON', async ({ app }) => {
  await app.getByRole('radio', { name: /^Accept edits/ }).check();
  await app.getByLabel('Model for this session').selectOption('Other, by full name');
  await expect(app.getByRole('button', { name: 'Copy command' })).toBeDisabled();
  await app.getByLabel('Full model name').fill('claude-opus-5-6');
  await app.getByLabel('Turn it on for this session').check();
  await app.getByLabel('Session name').fill("Zoé's $(whoami); test");
  await expect(command(app)).toHaveText(
    "claude --remote-control 'Zoé'\\''s $(whoami); test' --model claude-opus-5-6 --permission-mode acceptEdits",
  );
  await app.getByLabel('Your Claude Code version').fill('2.1.355 (Claude Code)');
  await expect(app.locator('#notes')).toContainText('No documented minimum');

  await app.getByRole('radio', { name: /^Inline JSON/ }).check();
  await expect(command(app)).toContainText(
    `--settings '{"model":"claude-opus-5-6","permissions":{"defaultMode":"acceptEdits"}}'`,
  );
  await app.getByLabel('Your terminal').selectOption('PowerShell (Windows)');
  await expect(app.locator('#method-error')).toContainText('not reliable in PowerShell');

  await app.getByRole('radio', { name: /^Settings file/ }).check();
  await app.getByLabel('Path of the settings file').fill('./work.json');
  await expect(command(app)).toHaveText(
    "claude --remote-control 'Zoé''s $(whoami); test' --settings ./work.json",
  );
  const settings = await downloaded(app, 'Download JSON');
  expect(settings.name).toBe('work.json');
  expect(JSON.parse(settings.text)).toEqual({
    $schema: 'https://json.schemastore.org/claude-code-settings.json',
    model: 'claude-opus-5-6',
    permissions: { defaultMode: 'acceptEdits' },
  });
  const saved = await downloaded(app, 'Download .txt');
  expect(saved.text.trim()).toBe(await command(app).textContent());
});

test('deny rules and the sandbox, from clicks to command', async ({ app }) => {
  await app.getByRole('checkbox', { name: /^Push with git/ }).check();
  await expect(command(app)).toHaveText(
    "claude --disallowedTools 'Bash(git push *)' --permission-mode default",
  );
  const own = app.getByLabel('Your own rules');
  await own.fill('Write(docs/**)');
  await expect(app.locator('#denyTyped-error')).toContainText('Write Edit(docs/**)');
  await expect(app.getByRole('button', { name: 'Copy command' })).toBeDisabled();
  await own.fill('Edit(docs/**)');
  await expect(command(app)).toContainText("'Edit(docs/**)'");

  const sites = app.getByLabel('Allowed sites');
  await expect(sites).toBeHidden();
  await app.getByLabel('Limit what shell commands can reach').check();
  await expect(app.getByLabel('Never run a command again outside')).toBeChecked();
  await sites.fill('registry.npmjs.org');
  await app.getByLabel('Refuse every other site').check();
  await expect(app.locator('#notes')).toContainText('not a security boundary');
  await expect(command(app)).toHaveText(
    `claude --settings '{"permissions":{"deny":["Bash(git push *)","Edit(docs/**)"]},"sandbox":{"enabled":true,"failIfUnavailable":true,"allowUnsandboxedCommands":false,"autoAllowBashIfSandboxed":false,"network":{"allowedDomains":["registry.npmjs.org"],"strictAllowlist":true}}}' --permission-mode default`,
  );
  await app.getByLabel('Your terminal').selectOption('PowerShell (Windows)');
  await expect(app.locator('#sandbox-error')).toContainText('WSL2');
  await expect(command(app)).not.toContainText('claude');
});

test('Bypass gives nothing until confirmed, and forgets the confirmation', async ({ app }) => {
  const confirm = app.getByLabel(/isolated container or VM/);
  await expect(confirm).toBeHidden();
  await app.getByRole('radio', { name: /^Bypass/ }).check();
  await expect(command(app)).not.toContainText('claude');
  await expect(app.getByRole('button', { name: 'Copy JSON' })).toBeDisabled();
  await confirm.check();
  await expect(command(app)).toHaveText('claude --permission-mode bypassPermissions');
  await expect(app.locator('#notes [data-level="high"]')).toBeVisible();
  await app.getByRole('radio', { name: /^Manual/ }).check();
  await app.getByRole('radio', { name: /^Bypass/ }).check();
  await expect(confirm).not.toBeChecked();
});

test('works with the keyboard alone', async ({ app }) => {
  await app.keyboard.press('Tab');
  await expect(app.getByRole('link', { name: 'Skip to the settings' })).toBeFocused();
  await app.keyboard.press('Enter');
  await app.keyboard.press('Tab');
  await expect(app.getByRole('radio', { name: /^Manual/ })).toBeFocused();
  await app.keyboard.press('ArrowDown');
  await expect(command(app)).toHaveText('claude --permission-mode plan');
  const copy = app.getByRole('button', { name: 'Copy command' });
  for (let i = 0; i < 45; i++) {
    if (await copy.evaluate((button) => button === document.activeElement)) break;
    await app.keyboard.press('Tab');
  }
  await expect(copy).toBeFocused();
  await app.keyboard.press('Enter');
  await expect(app.getByRole('status')).toHaveText('Command copied.');
});

test('each reason to skip permissions leads to a better mode', async ({ app }) => {
  await expect(app.getByRole('heading', { level: 1 })).toContainText('Still starting Claude');
  await expect(app.locator('#swaps')).not.toContainText('bypassPermissions');
  for (const [name, mode] of [
    ['Use Auto', 'auto'],
    ['Use Accept edits', 'acceptEdits'],
    ['Use Plan', 'plan'],
    ['Use Don’t ask', 'dontAsk'],
  ] as const) {
    await app.getByRole('button', { name }).click();
    await expect(command(app)).toHaveText(`claude --permission-mode ${mode}`);
    await expect(command(app)).toBeInViewport();
  }
  await app.getByRole('button', { name: 'Use Bypass permissions' }).click();
  await expect(command(app)).not.toContainText('claude');
  await expect(app.getByLabel(/isolated container or VM/)).toBeInViewport();
});

test('selects the command when the browser refuses to copy', async ({ app }) => {
  await app.evaluate(() => {
    navigator.clipboard.writeText = () => Promise.reject(new Error('refused'));
    Object.defineProperty(document, 'execCommand', { value: () => false });
  });
  await app.getByRole('button', { name: 'Copy command' }).click();
  await expect(app.getByRole('status')).toContainText('press Ctrl+C');
  expect(await app.evaluate(() => getSelection()?.toString())).toBe(
    'claude --permission-mode default',
  );
});

test('fits a phone, with the command in view while choosing', async ({ app }) => {
  await app.setViewportSize({ width: 390, height: 844 });
  for (const item of [
    app.getByRole('heading', { level: 1 }),
    app.getByRole('radio', { name: /^Manual/ }),
    app.getByRole('radio', { name: /^Plan/ }),
    app.getByRole('button', { name: 'Copy command' }),
  ]) {
    await expect(item).toBeInViewport({ ratio: 1 });
  }
  await app.setViewportSize({ width: 360, height: 740 });
  for (const mode of [/^Manual/, /^Bypass/]) {
    await app.getByRole('radio', { name: mode }).focus();
    await expect(app.getByRole('radio', { name: mode })).toBeInViewport();
    await expect(command(app)).toBeInViewport();
    await expect(app.getByRole('button', { name: 'Copy command' })).toBeInViewport();
  }
  const overflow = await app.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);
});

for (const colorScheme of ['light', 'dark'] as const) {
  test(`has no detectable accessibility problem (${colorScheme})`, async ({ app }) => {
    await app.emulateMedia({ colorScheme });
    await app.evaluate(readFileSync(axePath, 'utf8'));
    const scan = () =>
      app.evaluate(async () => {
        const { axe } = window as unknown as { axe: { run: (o: object) => Promise<AxeResults> } };
        const { violations } = await axe.run({
          runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'],
        });
        return violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html).join(' | ')}`);
      });
    expect(await scan()).toEqual([]);

    // Every conditional field open, errors showing, catalog unfolded.
    await app.getByRole('radio', { name: /^Bypass/ }).check();
    await app.getByLabel('Model for this session').selectOption('Other, by full name');
    await app.getByLabel('Your own rules').fill('Write(docs/**)');
    await app.getByLabel('Limit what shell commands can reach').check();
    await app.getByLabel('Allowed sites').fill('https://example.com');
    await app.getByLabel('Turn it on for this session').check();
    await app.getByRole('radio', { name: /^Settings file/ }).check();
    await app.locator('summary').first().click();
    expect(await scan()).toEqual([]);
    await app.setViewportSize({ width: 360, height: 740 });
    expect(await scan()).toEqual([]);
  });
}
