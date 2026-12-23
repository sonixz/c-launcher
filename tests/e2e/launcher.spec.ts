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
const copyButton = (page: Page) => page.getByRole('button', { name: 'Copy command' });
const more = (page: Page) => page.getByRole('button', { name: 'More' });
const folderLimit = (page: Page, name: string) => page.getByRole('radio', { name, exact: true });
const otherFolders = (page: Page) => page.getByLabel(/^Other folders to keep open/);
const launchFolder = (page: Page) => page.getByLabel(/^Launch folder/);
/** The rows of the scope tree, as a screen reader would say them. */
const reach = (page: Page) => page.getByRole('list', { name: /file tools can reach/ });
/** Top of the page: the command is docked at the bottom of the window. */
const toTop = (page: Page) =>
  page.evaluate(() => {
    scrollTo({ top: 0, behavior: 'instant' });
  });
/**
 * Whether one thing ends above the top of another, by default the command panel.
 * To use with `expect.poll`: the page may still be scrolling there.
 */
const above =
  (page: Page, upper: string, lower = '#output') =>
  async () =>
    (await box(page, upper)).bottom <= (await box(page, lower)).top;
const box = (page: Page, selector: string) =>
  page
    .locator(selector)
    .first()
    .evaluate((node) => {
      const { top, bottom, left, right } = node.getBoundingClientRect();
      return { top, bottom, left, right };
    });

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
  await page.getByRole('radio', { name: /^Auto/ }).check();
  await page.getByRole('checkbox', { name: /^Read secret files/ }).check();
  await page.getByRole('checkbox', { name: /^Push with git/ }).check();
  await page.getByLabel('Limit what shell commands can reach').check();
  await page.getByLabel('Allowed sites').fill('registry.npmjs.org');
  await model(page).selectOption('Opus');
  await remoteControl(page).check();
}

/** The strictest folder limit, with two other folders: one more row of cards and a field. */
async function limitFolders(page: Page): Promise<void> {
  await launchFolder(page).fill('~/a-long-launch-folder/with-many-parts/and-some-more-of-them');
  await folderLimit(page, 'Read and write only here').check();
  await otherFolders(page).fill('../shared-docs\n~/a-long-folder/with-many-parts/and-some-more');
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

  await copyButton(app).click();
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
  await expect(copyButton(app)).toBeDisabled();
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
  await expect(copyButton(app)).toBeDisabled();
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

test('a folder limit, from one click to the command', async ({ app }) => {
  const cards = app.locator('#folders .option');
  await expect(cards).toHaveCount(3);
  await expect(folderLimit(app, 'Anywhere')).toBeChecked();
  // The launch folder needs no path. The field for other folders shows only with a limit.
  await expect(app.getByText('you need no path for it')).toBeVisible();
  await expect(otherFolders(app)).toBeHidden();
  await expect(cards.nth(1)).toContainText('shell commands not included');

  // One click anywhere on the card picks it, and the command changes.
  await cards.nth(1).click({ position: { x: 24, y: 70 } });
  await expect(folderLimit(app, 'Write only here')).toBeChecked();
  await expect(command(app)).toHaveText(
    `claude --settings '{"permissions":{"blockWritesOutsideWorkingDirectories":true}}' --permission-mode default`,
  );
  await expect(command(app).locator('.fresh')).toContainText('--settings');
  await expect(summary(app)).toHaveText([
    'Manual',
    'No deny rules',
    'Folder limit, writes',
    'No sandbox',
  ]);
  // What it leaves open is said before the copy.
  await expect(app.locator('#notes [data-level="caution"]')).toContainText(
    'Shell commands, MCP tools and hooks can still write elsewhere',
  );

  // Other folders: a path that would empty the limit is refused, with what to write.
  await expect(otherFolders(app)).toBeVisible();
  await otherFolders(app).fill('~');
  await expect(app.locator('#extraFolders-error')).toContainText('your whole home folder');
  await expect(otherFolders(app)).toHaveAttribute('aria-invalid', 'true');
  await expect(copyButton(app)).toBeDisabled();
  await expect(app.locator('#notes-link')).toHaveAttribute('href', '#extraFolders');
  await otherFolders(app).fill('../shared docs\n~/notes');
  await expect(command(app)).toHaveText(
    `claude --settings '{"permissions":{"blockWritesOutsideWorkingDirectories":true}}' --add-dir '../shared docs' ~/notes --permission-mode default`,
  );

  // With the keyboard: the arrow moves to the next card.
  await folderLimit(app, 'Write only here').focus();
  await app.keyboard.press('ArrowDown');
  await expect(folderLimit(app, 'Read and write only here')).toBeChecked();
  await expect(summary(app).nth(2)).toHaveText('Folder limit, reads and writes');
  await expect(json(app)).toContainText('"blockReadsOutsideWorkingDirectories": true');
  await expect(app.locator('#json-help')).toContainText('An editor may underline');
  await expect(app.locator('#notes')).toContainText('With reads limited');

  // The keys have no flag, and inline JSON is refused in PowerShell: the page says what to pick.
  await powerShell(app).check();
  await expect(command(app)).not.toContainText('claude');
  await expect(app.locator('#method-error')).toContainText('Choose “Settings file”');
  await expect(app.locator('#notes-link')).toHaveAttribute('href', '#method-title');
  await app.getByRole('radio', { name: /^Settings file/ }).check();
  await expect(command(app)).toHaveText('claude --settings ./c-launcher.settings.json');
  const settings = await downloaded(app, 'Download JSON');
  expect(JSON.parse(settings.text)).toEqual({
    $schema: 'https://json.schemastore.org/claude-code-settings.json',
    permissions: {
      defaultMode: 'default',
      additionalDirectories: ['../shared docs', '~/notes'],
      blockReadsOutsideWorkingDirectories: true,
      blockWritesOutsideWorkingDirectories: true,
    },
  });

  // Back to no limit: the field goes, and nothing about folders is written.
  await folderLimit(app, 'Anywhere').check();
  await expect(otherFolders(app)).toBeHidden();
  await expect(json(app)).not.toContainText('Directories');
  await expect(summary(app)).toHaveText(['Manual', 'No deny rules', 'No sandbox']);
});

test('a launch folder starts the command, and the tree shows the scope', async ({ app }) => {
  const rows = reach(app).getByRole('listitem');
  // At rest: no path is known, and nothing is refused.
  await expect(rows).toHaveText([
    /^The folder you run the command in.*Read open.*Write open$/,
    /^Everywhere else on this computer.*Read open.*Write open$/,
  ]);
  await expect(app.getByText('the page does not look at your disk')).toBeVisible();
  await expect(app.locator('#reach-shell')).toContainText(
    'A shell command can still read and write',
  );

  // A path pasted from a file manager, quotes included: the command goes there first.
  await launchFolder(app).fill('"~/projects/my app"');
  await expect(command(app)).toHaveText(
    "cd ~/'projects/my app' && claude --permission-mode default",
  );
  await expect(command(app).locator('.fresh')).toHaveText("cd ~/'projects/my app' &&");
  await expect(rows.first()).toContainText('~/projects/my app');
  await expect(rows.first()).toContainText('Claude starts here');
  await expect(app.locator('#notes')).toContainText('goes to your launch folder first');
  await expect(app.locator('#json-help')).toContainText('The launch folder is not in it');
  await expect(json(app)).not.toContainText('projects');

  // One click on a card changes the tree at once.
  await folderLimit(app, 'Write only here').check();
  await expect(rows.last()).toHaveText(/^Everywhere else.*Read open.*Write refused$/);
  await otherFolders(app).fill('../shared-docs');
  await app.getByRole('checkbox', { name: /^Read secret files/ }).check();
  await app.getByRole('checkbox', { name: /^Read credentials/ }).check();
  await expect(rows).toHaveText([
    /^~\/projects\/my app.*Read open.*Write open$/,
    /^\.env, \.env\.\* and secrets\/.*Read refused.*Write refused$/,
    /^\.\.\/shared-docs.*other folder.*Read open.*Write open$/,
    /^~\/\.ssh, ~\/\.aws and 8 more.*Read refused.*Write refused$/,
    /^Everywhere else.*Read open.*Write refused$/,
  ]);
  await folderLimit(app, 'Read and write only here').check();
  await expect(rows.last()).toHaveText(/Read refused.*Write refused$/);
  await expect(app.locator('#reach-shell')).toContainText('asks you first');
  await app.getByLabel('Limit what shell commands can reach').check();
  await expect(app.locator('#reach-shell')).toContainText('Sandboxed shell commands write only');
  await app.getByLabel('Limit what shell commands can reach').uncheck();
  // Open and refused are not risk levels: no risk colour marks them.
  for (const tag of await reach(app).locator('[data-access]').all()) {
    expect(await tag.getAttribute('data-level')).toBeNull();
  }

  // A path that depends on where the terminal is, is refused with what to write.
  await launchFolder(app).fill('projects/app');
  await expect(app.locator('#launchFolder-error')).toContainText('Type the full path');
  await expect(launchFolder(app)).toHaveAttribute('aria-invalid', 'true');
  await expect(copyButton(app)).toBeDisabled();
  await expect(app.locator('#notes-link')).toHaveAttribute('href', '#launchFolder');
  await expect(rows.first()).toContainText('The folder you run the command in');

  // PowerShell has no “and then” before version 7: the move stops the line another way.
  await launchFolder(app).fill('C:\\work\\my app');
  await powerShell(app).check();
  await app.getByRole('radio', { name: /^Settings file/ }).check();
  await expect(command(app)).toHaveText(
    "Set-Location -LiteralPath 'C:\\work\\my app' -ErrorAction Stop; claude --settings ./c-launcher.settings.json",
  );
  await launchFolder(app).fill('');
  await expect(command(app)).toHaveText('claude --settings ./c-launcher.settings.json');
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
  const copy = copyButton(app);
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

test('each mode card carries the reason it answers, and one click picks it', async ({ app }) => {
  await expect(app.getByRole('heading', { level: 1 })).toContainText('Still starting Claude');
  await expect(app.locator('.kicker')).toHaveText('A free command builder for Claude Code');
  const cards = app.locator('#modes .option');
  await expect(cards).toHaveCount(6);
  for (const [reason, label, mode, why] of [
    ['It asks me too often.', 'Auto', 'auto', 'A classifier reviews actions'],
    ['Let it edit. I’ll read the diff.', 'Accept edits', 'acceptEdits', 'still asks'],
    ['I don’t know this codebase yet.', 'Plan', 'plan', 'You approve the plan'],
    ['It runs in CI. Nobody can answer.', 'Don’t ask', 'dontAsk', 'refused, not run'],
  ] as const) {
    const card = cards.filter({ hasText: reason });
    await expect(card).toHaveCount(1);
    // Anywhere on the card, not only on its round mark.
    await card.locator('.quote').click();
    const radio = app.getByRole('radio', { name: new RegExp(`^${label}`) });
    await expect(radio).toBeChecked();
    await expect(radio).toHaveAccessibleDescription(new RegExp(reason.slice(0, 12)));
    await expect(app.locator('#modes .option:has(:checked)')).toHaveCount(1);
    await expect(app.locator('#reason-answer')).toContainText(why);
    await expect(command(app)).toHaveText(`claude --permission-mode ${mode}`);
    await expect(command(app)).toBeInViewport();
  }
  await cards.filter({ hasText: 'I really want no prompts at all.' }).locator('.name').click();
  await expect(app.locator('#reason-answer')).toContainText('a container or a VM');
  await expect(command(app)).not.toContainText('claude');
  const confirm = app.getByLabel(/isolated container or VM/);
  await expect(confirm).toBeInViewport({ ratio: 1 });
  // The box to tick ends up above the docked command, not under it.
  await expect.poll(above(app, '#bypass-row')).toBe(true);
  // From the docked command, one link goes to what blocks it.
  await toTop(app);
  await app.getByRole('link', { name: 'Show what to fix' }).click();
  await expect(confirm).toBeInViewport({ ratio: 1 });
  // The card that answers no reason says nothing more under the grid.
  await cards.filter({ hasText: 'I’d rather be asked first.' }).click();
  await expect(app.locator('#reason-answer')).toBeEmpty();
  // One place per choice: a reason is a card, not a second button somewhere else.
  await expect(app.getByRole('button', { name: /It asks me too often/ })).toHaveCount(0);
  // The link on a card goes to the docs and does not pick the card.
  await expect(cards.nth(3).getByRole('link', { name: 'docs: Auto' })).toHaveAttribute(
    'href',
    /permission-modes/,
  );
});

test('says why it exists and who it is for', async ({ app }) => {
  const nav = app.getByRole('navigation', { name: 'Page' });
  await nav.getByRole('link', { name: 'Why', exact: true }).click();
  const why = app.getByRole('region', { name: 'Why this page exists' });
  await expect(why.getByRole('heading', { level: 2 })).toBeInViewport();
  await expect(why.getByRole('heading', { level: 3 })).toHaveCount(4);
  // The flag turns off most checks, not all: deny rules still hold.
  await expect(why).toContainText('turns off most safety checks');
  await expect(why.getByRole('list', { name: 'Who it is for' }).getByRole('listitem')).toHaveCount(
    4,
  );
  await expect(why).toContainText('you run it yourself');

  // The limits stay in the open, as cards: what each layer does and what it leaves open.
  await nav.getByRole('link', { name: 'Limits' }).click();
  const limits = app.getByRole('region', { name: 'What these settings do not do' });
  await expect(limits.getByRole('heading', { level: 2 })).toBeInViewport();
  await expect(limits.getByRole('listitem')).toHaveCount(5);
  await expect(limits.getByText('Leaves open')).toHaveCount(4);
  await expect(limits).toContainText('not a security boundary');
  await expect(limits).toContainText('Shell commands, MCP tools and hooks are not held by it');

  // The rest is folded, and a link to a folded section opens it.
  const catalog = app.locator('#catalog');
  await expect(catalog).not.toHaveAttribute('open');
  await expect(app.locator('#catalog-list')).toBeHidden();
  await nav.getByRole('link', { name: 'Catalog' }).click();
  await expect(catalog).toHaveAttribute('open');
  await expect(catalog.locator('summary').first()).toBeInViewport();
  await expect(app.locator('#catalog-list > details')).toHaveCount(22);
  await app.getByText('Where the JSON can live').click();
  await expect(app.locator('#where')).toContainText('~/.claude/settings.json');
});

test('the theme button switches light and dark, and nothing is stored', async ({ app }) => {
  await app.emulateMedia({ colorScheme: 'light' });
  const background = () => app.evaluate(() => getComputedStyle(document.body).backgroundColor);
  const light = await background();
  // With the keyboard: after the skip link and the five links of the menu.
  for (let i = 0; i < 7; i++) await app.keyboard.press('Tab');
  await expect(app.getByRole('button', { name: 'Switch to dark theme' })).toBeFocused();
  await app.keyboard.press('Enter');
  await expect(app.locator('html')).toHaveAttribute('data-theme', 'dark');
  expect(await background()).not.toBe(light);
  await app.keyboard.press('Enter');
  await expect(app.locator('html')).toHaveAttribute('data-theme', 'light');
  // With the mouse.
  await app.getByRole('button', { name: 'Switch to dark theme' }).click();
  await expect(app.locator('html')).toHaveAttribute('data-theme', 'dark');
  expect(await background()).not.toBe(light);
  await app.getByRole('button', { name: 'Switch to light theme' }).click();
  expect(await background()).toBe(light);
  // At the instant of the switch a chosen card is already on its new fill: with a fade, its
  // text would sit for a moment on the other theme's colour, at 2 to 1.
  const fills = await app.evaluate(() => {
    const card = document.querySelector('#modes .option:has(:checked)');
    if (!card) return [];
    const before = getComputedStyle(card).backgroundColor;
    document.documentElement.dataset.theme = 'dark';
    const atOnce = getComputedStyle(card).backgroundColor;
    delete document.documentElement.dataset.theme;
    return [before, atOnce];
  });
  expect(fills).toHaveLength(2);
  expect(fills[1]).not.toBe(fills[0]);
  // The system's choice is the default, and the button starts from it.
  await app.reload();
  await expect(app.locator('html')).not.toHaveAttribute('data-theme');
  await app.emulateMedia({ colorScheme: 'dark' });
  await expect(app.getByRole('button', { name: 'Switch to light theme' })).toBeVisible();
  expect(await background()).not.toBe(light);
  await chooseALot(app);
  expect(
    await app.evaluate(() => [localStorage.length, sessionStorage.length, document.cookie]),
  ).toEqual([0, 0, '']);
});

test('one centred column, and every block on the same two edges', async ({ app }) => {
  for (const width of [1280, 1440, 1920] as const) {
    await app.setViewportSize({ width, height: 900 });
    const page = await app.evaluate(() => document.documentElement.clientWidth);
    const edges = await Promise.all(
      [
        '#modes',
        '#deny-presets + .own',
        '.sandbox',
        '.extras .grid',
        '#output',
        '.after',
        '#folders',
      ].map((selector) => box(app, selector)),
    );
    const [modes] = edges;
    if (!modes) throw new Error('no mode grid');
    // Equal margins on both sides, to the pixel.
    expect(Math.abs(modes.left - (page - modes.right)), `${String(width)} px`).toBeLessThan(1);
    for (const edge of edges) {
      expect(Math.abs(edge.right - modes.right), `${String(width)} px, right`).toBeLessThan(1);
    }
    for (const edge of [edges[0], edges[2], edges[3], edges[4], edges[5], edges[6]]) {
      expect(Math.abs((edge?.left ?? 0) - modes.left), `${String(width)} px, left`).toBeLessThan(1);
    }
    // The headline sits on the same axis.
    const title = await box(app, 'h1');
    expect(Math.abs((title.left + title.right) / 2 - page / 2)).toBeLessThan(1);
  }
});

test('selects the command when the browser refuses to copy', async ({ app }) => {
  await app.evaluate(() => {
    navigator.clipboard.writeText = () => Promise.reject(new Error('refused'));
    Object.defineProperty(document, 'execCommand', { value: () => false });
  });
  await copyButton(app).click();
  await expect(app.getByRole('status')).toContainText('press Ctrl+C');
  expect(await app.evaluate(() => getSelection()?.toString())).toBe(
    'claude --permission-mode default',
  );
});

test('fits a phone, with a short docked command while choosing', async ({ app }) => {
  await app.setViewportSize({ width: 390, height: 844 });
  const copy = copyButton(app);
  for (const item of [
    app.getByRole('heading', { level: 1 }),
    app.locator('.lede'),
    app.getByText('Step 1 of 3'),
    app.getByRole('radio', { name: /^Manual/ }),
    copy,
  ]) {
    await expect(item).toBeInViewport({ ratio: 1 });
  }
  // The first card is above the docked command, not under it, and the command stays small.
  await expect.poll(above(app, '#modes .option')).toBe(true);
  await chooseALot(app);
  await toTop(app);
  const share = async () => {
    const edges = await box(app, '#output');
    return (edges.bottom - edges.top) / 844;
  };
  await expect.poll(share).toBeLessThanOrEqual(0.2);
  expect(await stickingOut(app)).toEqual([]);

  // One tap shows the whole command, the terminal choice and the notes; one more folds it back.
  await expect(powerShell(app)).toBeHidden();
  await more(app).click();
  await expect(powerShell(app)).toBeVisible();
  await expect(app.locator('#notes-link')).toBeInViewport({ ratio: 1 });
  await expect(copy).toBeInViewport({ ratio: 1 });
  expect(await command(app).evaluate((pre) => getComputedStyle(pre).whiteSpace)).toBe('pre-wrap');
  expect(await stickingOut(app)).toEqual([]);
  await app.keyboard.press('Escape');
  await expect(powerShell(app)).toBeHidden();
  await expect(more(app)).toBeFocused();

  // With a setting to fix, the folded command says where: that link is never hidden.
  await model(app).selectOption('Other, by full name');
  await toTop(app);
  await app.getByRole('link', { name: 'Show what to fix' }).click();
  await expect(app.getByLabel('Full model name')).toBeInViewport({ ratio: 1 });
  await app.getByLabel('Full model name').fill('claude-opus-5-6');

  // At the end of the page the command takes its place, whole, with nothing to unfold.
  await app.locator('#finish').scrollIntoViewIfNeeded();
  await app.getByRole('heading', { name: 'Before you run it' }).scrollIntoViewIfNeeded();
  await expect(more(app)).toBeHidden();
  await expect(powerShell(app)).toBeVisible();
  expect(await command(app).evaluate((pre) => getComputedStyle(pre).whiteSpace)).toBe('pre-wrap');
  expect(await stickingOut(app)).toEqual([]);

  await app.reload();
  await app.setViewportSize({ width: 360, height: 740 });
  for (const mode of [/^Manual/, /^Bypass/]) {
    const radio = app.getByRole('radio', { name: mode });
    await radio.focus();
    await expect(radio).toBeInViewport({ ratio: 1 });
    // Above the docked command, not behind it, once the page has finished scrolling there.
    await expect
      .poll(() =>
        radio.evaluate(
          (node) =>
            node.getBoundingClientRect().bottom <=
            (document.querySelector('#output')?.getBoundingClientRect().top ?? 0),
        ),
      )
      .toBe(true);
    await expect(command(app)).toBeInViewport();
    await expect(copy).toBeInViewport();
  }
  expect(await stickingOut(app)).toEqual([]);
});

test('on a wide screen the docked command is cut short, with a button for the rest', async ({
  app,
}) => {
  await app.setViewportSize({ width: 1280, height: 900 });
  // A short command needs no button, and both terminals are one click away.
  await expect(more(app)).toBeHidden();
  await expect(powerShell(app)).toBeVisible();
  await app.getByRole('checkbox', { name: /^Read credentials/ }).check();
  await app.getByLabel('Limit what shell commands can reach').check();
  await toTop(app);
  const lines = () =>
    command(app).evaluate((pre) =>
      Math.round(pre.getBoundingClientRect().height / parseFloat(getComputedStyle(pre).lineHeight)),
    );
  const share = async () => {
    const edges = await box(app, '#output');
    return (edges.bottom - edges.top) / (app.viewportSize()?.height ?? 1);
  };
  // Two lines of it, and under a fifth of the window.
  await expect.poll(lines).toBe(2);
  await expect.poll(share).toBeLessThanOrEqual(0.2);
  await more(app).click();
  await expect.poll(lines).toBeGreaterThan(2);
  await app.getByRole('button', { name: 'Less' }).click();
  await expect.poll(lines).toBe(2);
  // A lower window, such as a small laptop, gets one line.
  await app.setViewportSize({ width: 1280, height: 720 });
  await expect.poll(lines).toBe(1);
  await expect.poll(share).toBeLessThanOrEqual(0.2);
  await expect(more(app)).toBeVisible();
  // From the docked command, the notes are one click away; there the command is whole.
  await app.getByRole('link', { name: /notes$/ }).click();
  await expect(app.getByRole('heading', { name: 'Before you run it' })).toBeInViewport();
  await expect(more(app)).toBeHidden();
  await expect.poll(lines).toBeGreaterThan(2);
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
    await expect(copyButton(app)).toBeInViewport({ ratio: 1 });
  }
  // On a 1280 by 720 laptop the first screen says what the page is, asks its question,
  // and shows where to start, the first row of cards and the command.
  await app.setViewportSize({ width: 1280, height: 720 });
  for (const item of [
    app.locator('.kicker'),
    app.getByRole('heading', { level: 1 }),
    app.locator('.lede'),
    app.getByText('Step 1 of 3'),
    app.locator('#modes .option').nth(0),
    app.locator('#modes .option').nth(1),
    app.locator('#modes .option').nth(2),
    command(app),
    copyButton(app),
  ]) {
    await expect(item).toBeInViewport({ ratio: 1 });
  }
  // The whole first row is above the docked command, not under it.
  await expect.poll(above(app, '#modes .option:nth-child(3)')).toBe(true);
  await chooseALot(app);
  await limitFolders(app);
  for (const [width, height] of sizes) {
    await app.setViewportSize({ width, height });
    expect(await stickingOut(app), `${String(width)} px wide, many choices`).toEqual([]);
    await expect(copyButton(app)).toBeInViewport({ ratio: 1 });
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
    await expect(more(app)).toBeHidden();
    await expect(powerShell(app)).toBeVisible();
    expect(await stickingOut(app), `${String(width)} by ${String(height)}`).toEqual([]);
  }
});

test('forced colours and reduced motion: state keeps a shape, nothing moves', async ({ app }) => {
  await app.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
  // The folders first: the last choice made is the one marked in the command.
  await limitFolders(app);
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
    '#folders .option:has(:checked)',
    '.seg label:has(:checked)',
    '.sandbox:has(:checked)',
  ]) {
    expect(await style(chosen, 'outlineStyle'), chosen).toBe('solid');
  }
  expect(await style('#modes .option:not(:has(:checked))', 'outlineStyle')).toBe('none');
  // Round marks, ticks and switches fall back to the system's own controls.
  for (const control of ['#sandbox', '#modes input', '#deny-presets input', '#folders input']) {
    expect(await style(control, 'appearance'), control).toBe('auto');
  }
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
    await folderLimit(app, 'Read and write only here').check();
    await otherFolders(app).fill('~');
    await launchFolder(app).fill('projects/app');
    await app.getByRole('checkbox', { name: /^Read secret files/ }).check();
    await app.getByLabel('Limit what shell commands can reach').check();
    await app.getByLabel('Allowed sites').fill('https://example.com');
    await remoteControl(app).check();
    await app.getByRole('radio', { name: /^Settings file/ }).check();
    for (const fold of ['#where', '#missing', '#catalog']) {
      await app.locator(`${fold} > summary`).click();
    }
    await app.locator('#catalog-list summary').first().click();
    expect(await scan()).toEqual([]);
    // The other theme, chosen with the button, scanned at once: no fill fades behind the text.
    await app.getByRole('button', { name: /^Switch to/ }).click();
    expect(await scan(), 'theme switched by hand').toEqual([]);
    await app.getByRole('button', { name: /^Switch to/ }).click();
    // A tablet and a phone, with the docked command folded, then open.
    for (const [width, height] of [
      [768, 1024],
      [360, 740],
    ] as const) {
      await app.setViewportSize({ width, height });
      await toTop(app);
      expect(await scan(), `${String(width)} px, command folded`).toEqual([]);
      await more(app).click();
      expect(await scan(), `${String(width)} px, command open`).toEqual([]);
      await app.getByRole('button', { name: 'Less' }).click();
    }
  });
}
