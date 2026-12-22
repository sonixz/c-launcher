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
const summary = (page: Page) => page.locator('#posture li');
const model = (page: Page) => page.getByLabel('Model', { exact: true });
const remoteControl = (page: Page) => page.getByRole('checkbox', { name: 'Remote Control' });
const powerShell = (page: Page) => page.getByRole('radio', { name: 'PowerShell' });

/** What sticks out of the screen sideways, at the current size. Scrolling boxes are left out. */
const stickingOut = (page: Page) =>
  page.evaluate(() => {
    const width = document.documentElement.clientWidth;
    const clipped = (element: Element): boolean => {
      for (let parent = element.parentElement; parent; parent = parent.parentElement) {
        if (parent !== document.body && getComputedStyle(parent).overflowX !== 'visible')
          return true;
      }
      return false;
    };
    const found = [...document.querySelectorAll('body *')]
      .filter((element) => element.getClientRects().length > 0 && !element.closest('.skip, .wide'))
      .filter((element) => {
        const box = element.getBoundingClientRect();
        return (box.right > width + 0.5 || box.left < -0.5) && !clipped(element);
      })
      .map((element) => `${element.tagName}.${element.className}`);
    const sideways = document.documentElement.scrollWidth - width;
    return sideways === 0 ? found : [`page scrolls sideways by ${String(sideways)} px`, ...found];
  });

/** Several choices at once: a long command, conditional fields open, notes. */
async function chooseALot(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'It asks me too often.' }).click();
  await page.getByRole('checkbox', { name: /^Read secret files/ }).check();
  await page.getByRole('checkbox', { name: /^Push with git/ }).check();
  await page.getByLabel('Limit what shell commands can reach').check();
  await page.getByLabel('Allowed sites').fill('registry.npmjs.org');
  await model(page).selectOption('Opus');
  await remoteControl(page).check();
}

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
  await expect(command(app).locator('.fresh')).toHaveText('--permission-mode plan');
  await expect(summary(app)).toHaveText(['Plan', 'No deny rules', 'No sandbox']);
  await expect(json(app)).toContainText('"defaultMode": "plan"');

  await app.getByRole('button', { name: 'Copy command' }).click();
  await expect(app.getByRole('status')).toHaveText('Command copied.');
  // Paste it back through the keyboard, as a user would.
  await app.getByLabel('Your Claude Code version').focus();
  await app.keyboard.press('ControlOrMeta+V');
  await expect(app.getByLabel('Your Claude Code version')).toHaveValue(
    'claude --permission-mode plan',
  );
  // Nothing in the command changed with that field, so nothing is marked.
  await expect(command(app).locator('.fresh')).toHaveCount(0);
});

test('every field ends up in the command and the JSON', async ({ app }) => {
  await app.getByRole('radio', { name: /^Accept edits/ }).check();
  await model(app).selectOption('Other, by full name');
  await expect(app.getByRole('button', { name: 'Copy command' })).toBeDisabled();
  await app.getByLabel('Full model name').fill('claude-opus-5-6');
  await remoteControl(app).check();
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
  await powerShell(app).check();
  await expect(app.locator('#method-error')).toContainText('not reliable in PowerShell');

  // The file is needed before the command: its box opens by itself.
  await expect(app.getByRole('button', { name: 'Download JSON' })).toBeHidden();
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
  await expect(summary(app)).toHaveText(['Manual', '2 deny rules', 'Sandbox, strict']);
  await expect(command(app)).toHaveText(
    `claude --settings '{"permissions":{"deny":["Bash(git push *)","Edit(docs/**)"]},"sandbox":{"enabled":true,"failIfUnavailable":true,"allowUnsandboxedCommands":false,"autoAllowBashIfSandboxed":false,"network":{"allowedDomains":["registry.npmjs.org"],"strictAllowlist":true}}}' --permission-mode default`,
  );
  await powerShell(app).check();
  await expect(app.locator('#sandbox-error')).toContainText('WSL2');
  await expect(command(app)).not.toContainText('claude');
});

test('Bypass gives nothing until confirmed, and forgets the confirmation', async ({ app }) => {
  const confirm = app.getByLabel(/isolated container or VM/);
  await expect(confirm).toBeHidden();
  await app.getByRole('radio', { name: /^Bypass/ }).check();
  await expect(command(app)).not.toContainText('claude');
  await expect(app.locator('#copy-json')).toBeDisabled();
  await confirm.check();
  await expect(command(app)).toHaveText('claude --permission-mode bypassPermissions');
  // Said in words, not only in red: on the mode, in the summary and in the notes.
  await expect(app.locator('#modes .option[data-level="high"]')).toContainText('high risk');
  await expect(app.locator('#posture [data-level="high"]')).toHaveText('Bypass permissions');
  await expect(app.locator('#notes [data-level="high"]')).toContainText('High risk');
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
  // The choices on the command block are reached and changed the same way.
  await app.keyboard.press('Tab');
  await expect(app.getByRole('radio', { name: 'Flags' })).toBeFocused();
  await app.keyboard.press('ArrowRight');
  await expect(command(app)).toHaveText('claude --settings ./c-launcher.settings.json');
  await app.keyboard.press('Shift+Tab');
  await app.keyboard.press('Shift+Tab');
  await app.keyboard.press('Shift+Tab');
  await expect(app.getByRole('radio', { name: 'bash · zsh' })).toBeFocused();
  await app.keyboard.press('ArrowRight');
  await expect(command(app)).toHaveAttribute('data-shell', 'powershell');
});

test('each reason to skip permissions leads to a better mode', async ({ app }) => {
  await expect(app.getByRole('heading', { level: 1 })).toContainText('Still starting Claude');
  const reasons = app.getByRole('group', { name: 'Why do you reach for it?' });
  for (const [reason, mode, why] of [
    ['It asks me too often.', 'auto', 'A classifier reviews actions'],
    ['Let it edit. I’ll read the diff.', 'acceptEdits', 'Most of the rest still asks'],
    ['I don’t know this codebase yet.', 'plan', 'You approve the plan'],
    ['It runs in CI. Nobody can answer.', 'dontAsk', 'refused, not run'],
  ] as const) {
    const button = reasons.getByRole('button', { name: reason });
    await button.click();
    await expect(button).toHaveAttribute('aria-pressed', 'true');
    await expect(reasons.locator('[aria-pressed="true"]')).toHaveCount(1);
    await expect(app.locator('#reason-answer')).toContainText(why);
    await expect(command(app)).toHaveText(`claude --permission-mode ${mode}`);
    await expect(command(app)).toBeInViewport();
  }
  await reasons.getByRole('button', { name: 'I really want no prompts at all.' }).click();
  await expect(app.locator('#reason-answer')).toContainText('a container or a VM');
  await expect(command(app)).not.toContainText('claude');
  await expect(app.getByLabel(/isolated container or VM/)).toBeInViewport();
  // Picking a mode by hand that answers no reason leaves no reason pressed.
  await app.getByRole('radio', { name: /^Manual/ }).check();
  await expect(reasons.locator('[aria-pressed="true"]')).toHaveCount(0);
});

test('says why it exists and who it is for', async ({ app }) => {
  const nav = app.getByRole('navigation', { name: 'Page' });
  await nav.getByRole('link', { name: 'Why', exact: true }).click();
  const why = app.getByRole('region', { name: 'Why this page exists' });
  await expect(why.getByRole('heading', { level: 2 })).toBeInViewport();
  // The flag turns off most checks, not all: deny rules still hold.
  await expect(why).toContainText('turns off most safety checks');
  await expect(why.getByRole('list', { name: 'Who it is for' }).getByRole('listitem')).toHaveCount(
    4,
  );
  await expect(why).toContainText('you run it yourself');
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

test('fits a phone, with a short command bar while choosing', async ({ app }) => {
  await app.setViewportSize({ width: 390, height: 844 });
  const bar = app.locator('#output');
  const copy = app.getByRole('button', { name: 'Copy command' });
  for (const item of [
    app.getByRole('heading', { level: 1 }),
    app.getByRole('radio', { name: /^Manual/ }),
    app.getByRole('radio', { name: /^Plan/ }),
    copy,
  ]) {
    await expect(item).toBeInViewport({ ratio: 1 });
  }
  // The first two modes are above the bar, not under it, and the bar stays small.
  const edges = await app.evaluate(() => ({
    plan: document.querySelectorAll('#modes .option')[1]?.getBoundingClientRect().bottom ?? 0,
    bar: document.querySelector('#output')?.getBoundingClientRect().top ?? 0,
  }));
  expect(edges.plan).toBeLessThanOrEqual(edges.bar);
  await chooseALot(app);
  expect(((await bar.boundingBox())?.height ?? 844) / 844).toBeLessThanOrEqual(0.2);
  expect(await stickingOut(app)).toEqual([]);

  // One tap shows the whole command and the choices that go with it; one more folds it back.
  await expect(powerShell(app)).toBeHidden();
  await app.getByRole('button', { name: 'More' }).click();
  await expect(powerShell(app)).toBeVisible();
  await expect(app.getByRole('button', { name: 'Download .txt' })).toBeInViewport({ ratio: 1 });
  expect(await command(app).evaluate((box) => getComputedStyle(box).whiteSpace)).toBe('pre-wrap');
  expect(await stickingOut(app)).toEqual([]);
  await app.keyboard.press('Escape');
  await expect(powerShell(app)).toBeHidden();
  await expect(app.getByRole('button', { name: 'More' })).toBeFocused();

  // A setting to fix on the command block opens it again: it must not stay hidden.
  await app.getByRole('button', { name: 'More' }).click();
  await app.getByRole('radio', { name: 'Settings file' }).check();
  await app.getByRole('button', { name: 'Less' }).click();
  await app.evaluate(() => {
    const path = document.querySelector<HTMLInputElement>('#filePath');
    if (path) path.value = '';
    path?.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await expect(app.getByLabel('Path of the settings file')).toBeVisible();

  await app.reload();
  await app.setViewportSize({ width: 360, height: 740 });
  for (const mode of [/^Manual/, /^Bypass/]) {
    await app.getByRole('radio', { name: mode }).focus();
    await expect(app.getByRole('radio', { name: mode })).toBeInViewport();
    await expect(command(app)).toBeInViewport();
    await expect(copy).toBeInViewport();
  }
  expect(await stickingOut(app)).toEqual([]);
});

test('holds from a small phone to a wide monitor', async ({ app }) => {
  const sizes = [
    [320, 640],
    [360, 740],
    [390, 844],
    [414, 896],
    [600, 960],
    [768, 1024],
    [834, 1112],
    [1024, 768],
    [1280, 720],
    [1440, 900],
    [1920, 1080],
    [2560, 1440],
  ] as const;
  for (const [width, height] of sizes) {
    await app.setViewportSize({ width, height });
    expect(await stickingOut(app), `${String(width)} px wide, at rest`).toEqual([]);
    await expect(app.getByRole('button', { name: 'Copy command' })).toBeInViewport({ ratio: 1 });
  }
  // On a 1280 by 720 laptop, the first screen has the headline, two modes and the command.
  await app.setViewportSize({ width: 1280, height: 720 });
  for (const item of [
    app.getByRole('heading', { level: 1 }),
    app.getByRole('radio', { name: /^Manual/ }),
    app.getByRole('radio', { name: /^Plan/ }),
    command(app),
    app.getByRole('button', { name: 'Copy command' }),
  ]) {
    await expect(item).toBeInViewport({ ratio: 1 });
  }
  await chooseALot(app);
  for (const [width, height] of sizes) {
    await app.setViewportSize({ width, height });
    expect(await stickingOut(app), `${String(width)} px wide, many choices`).toEqual([]);
    await expect(app.getByRole('button', { name: 'Copy command' })).toBeInViewport({ ratio: 1 });
    await expect(command(app)).toBeInViewport();
  }
});

test('a short screen keeps the form free: the command takes its place in the page', async ({
  app,
}) => {
  // A phone on its side, a laptop zoomed to 200% and to 400%.
  for (const [width, height] of [
    [844, 390],
    [640, 360],
    [320, 180],
  ] as const) {
    await app.setViewportSize({ width, height });
    expect(await app.locator('#output').evaluate((box) => getComputedStyle(box).position)).toBe(
      'static',
    );
    await expect(app.getByRole('button', { name: 'More' })).toBeHidden();
    await expect(powerShell(app)).toBeVisible();
    expect(await stickingOut(app), `${String(width)} by ${String(height)}`).toEqual([]);
  }
});

test('forced colours and reduced motion: state keeps a shape, nothing moves', async ({ app }) => {
  await app.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
  await chooseALot(app);
  const style = (selector: string, property: 'outlineStyle' | 'appearance' | 'animationName') =>
    app
      .locator(selector)
      .first()
      .evaluate((node, name) => getComputedStyle(node)[name], property);
  // Chosen rows and buttons are outlined, since their background is no longer theirs.
  for (const chosen of [
    '#modes .option:has(:checked)',
    '#deny-presets .option:has(:checked)',
    '.seg label:has(:checked)',
    '.chip[aria-pressed="true"]',
  ]) {
    expect(await style(chosen, 'outlineStyle'), chosen).toBe('solid');
  }
  expect(await style('#modes .option:not(:has(:checked))', 'outlineStyle')).toBe('none');
  // The switches fall back to the system's own checkbox.
  expect(await style('#sandbox', 'appearance')).toBe('auto');
  await expect(command(app).locator('.fresh').first()).toBeVisible();
  expect(await style('#command .fresh', 'animationName')).toBe('none');

  await app.emulateMedia({ forcedColors: 'none', reducedMotion: 'reduce' });
  expect(await style('#command .fresh', 'animationName')).toBe('none');
  await app.emulateMedia({ forcedColors: 'none', reducedMotion: 'no-preference' });
  expect(await style('#command .fresh', 'animationName')).toBe('fresh');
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
    await model(app).selectOption('Other, by full name');
    await app.getByLabel('Your own rules').fill('Write(docs/**)');
    await app.getByLabel('Limit what shell commands can reach').check();
    await app.getByLabel('Allowed sites').fill('https://example.com');
    await remoteControl(app).check();
    await app.getByRole('button', { name: 'I really want no prompts at all.' }).click();
    await app.getByRole('radio', { name: /^Settings file/ }).check();
    await app.locator('#catalog-list summary').first().click();
    expect(await scan()).toEqual([]);
    // A tablet and a phone, with the command bar folded, then open.
    for (const [width, height] of [
      [768, 1024],
      [360, 740],
    ] as const) {
      await app.setViewportSize({ width, height });
      expect(await scan(), `${String(width)} px, bar folded`).toEqual([]);
      await app.getByRole('button', { name: 'More' }).click();
      expect(await scan(), `${String(width)} px, bar open`).toEqual([]);
      await app.getByRole('button', { name: 'Less' }).click();
    }
  });
}
