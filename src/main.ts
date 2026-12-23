/** The page: reads the form, calls `generate`, shows the result. No storage, no network. */

import {
  CATALOG,
  CHECKED_CLI_VERSION,
  CHECKED_ON,
  MODEL_CHOICES,
  PERMISSION_MODES,
  type CatalogEntry,
  type PermissionMode,
  type RiskLevel,
} from './catalog';
import { DENY_PRESETS, FOLDER_LIMITS, cleanPath, denyRules, type DenyPresetId } from './rules';
import { buildScope, type Access } from './scope';
import { SWAPS } from './swaps';
import {
  DEFAULT_CONFIG,
  generate,
  type Field,
  type LaunchConfig,
  type LaunchResult,
  type Method,
  type Note,
} from './generate';

const RISK_LABEL: Record<RiskLevel, string> = {
  low: 'low risk',
  caution: 'caution',
  high: 'high risk',
};
/** Written before a note that is more than information: colour alone must not say it. */
const NOTE_LABEL: Record<Note['level'], string> = {
  info: '',
  caution: 'Caution',
  high: 'High risk',
};
const ACCOUNT_MODEL_HELP =
  'Nothing is written about the model, so Claude Code uses the one from your account or settings.';
/** On the Manual card, which answers no reason to skip permissions. A wish, not a claim. */
const MANUAL_REASON = 'I’d rather be asked first.';

function byId<T extends HTMLElement>(id: string, type: new () => T): T {
  const element = document.getElementById(id);
  if (!(element instanceof type)) throw new Error(`Missing element #${id}`);
  return element;
}

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Partial<HTMLElementTagNameMap[K]> = {},
  ...children: (Node | string)[]
): HTMLElementTagNameMap[K] {
  const element = Object.assign(document.createElement(tag), props);
  element.append(...children);
  return element;
}

function riskTag(level: RiskLevel): HTMLElement {
  const tag = el('span', { className: 'tag' }, RISK_LABEL[level]);
  tag.dataset.level = level;
  return tag;
}

const form = byId('configure', HTMLFormElement);
const commandBox = byId('command', HTMLPreElement);
const jsonBox = byId('json', HTMLPreElement);
const status = byId('status', HTMLDivElement);
const terminal = byId('output', HTMLElement);
const toggle = byId('term-toggle', HTMLButtonElement);
const notesLink = byId('notes-link', HTMLAnchorElement);
const input = (id: string): HTMLInputElement => byId(id, HTMLInputElement);
const select = (id: string): HTMLSelectElement => byId(id, HTMLSelectElement);
const textarea = (id: string): HTMLTextAreaElement => byId(id, HTMLTextAreaElement);

/** One card per mode: its name and risk, the reason it answers, what it does, its source. */
function renderModes(): void {
  byId('modes', HTMLDivElement).append(
    ...PERMISSION_MODES.map((entry) => {
      const reason = SWAPS.find((swap) => swap.mode === entry.value)?.reason ?? MANUAL_REASON;
      const id = `mode-${entry.value}`;
      const radio = el('input', {
        type: 'radio',
        name: 'mode',
        value: entry.value,
        defaultChecked: entry.value === DEFAULT_CONFIG.mode,
      });
      // A short name, and the rest as its description: the card also holds a link.
      radio.setAttribute('aria-labelledby', `${id}-name ${id}-risk`);
      radio.setAttribute('aria-describedby', `${id}-quote ${id}-text`);
      const risk = riskTag(entry.risk.level);
      risk.id = `${id}-risk`;
      const option = el(
        'label',
        { className: 'option' },
        radio,
        el('span', { className: 'name', id: `${id}-name` }, entry.label),
        risk,
        el(
          'span',
          { className: 'about' },
          el('span', { className: 'quote', id: `${id}-quote` }, `“${reason}”`),
          el('span', { className: 'text', id: `${id}-text` }, entry.summary),
          ' ',
          docsLink(entry),
        ),
      );
      option.dataset.level = entry.risk.level;
      return option;
    }),
  );
}

/** How many rules one click adds, which depends on the terminal. */
const presetCounts = new Map<DenyPresetId, HTMLElement>();

function renderDenyPresets(): void {
  byId('deny-presets', HTMLDivElement).append(
    ...DENY_PRESETS.map((preset) => {
      const count = el('span', { className: 'rules' });
      presetCounts.set(preset.id, count);
      return el(
        'label',
        { className: 'option' },
        el('input', { type: 'checkbox', name: 'deny', value: preset.id }),
        el('span', { className: 'name' }, preset.label),
        el('span', { className: 'text' }, preset.help),
        count,
      );
    }),
  );
}

/** One card per folder limit. No path is asked: “here” is where Claude Code starts. */
function renderFolders(): void {
  byId('folders', HTMLDivElement).append(
    ...FOLDER_LIMITS.map((limit) => {
      const id = `folders-${limit.id}`;
      const radio = el('input', {
        type: 'radio',
        name: 'folders',
        value: limit.id,
        defaultChecked: limit.id === DEFAULT_CONFIG.folders,
      });
      radio.setAttribute('aria-labelledby', `${id}-name`);
      radio.setAttribute('aria-describedby', `${id}-text ${id}-scope`);
      return el(
        'label',
        { className: 'option' },
        radio,
        el('span', { className: 'name', id: `${id}-name` }, limit.label),
        el('span', { className: 'text', id: `${id}-text` }, limit.help),
        el('span', { className: 'rules', id: `${id}-scope` }, limit.scope),
      );
    }),
  );
}

/** Reading or writing, with its state in a word and a mark. No risk colour: it is not a risk. */
function accessTag(name: string, access: Access): HTMLElement {
  const tag = el('span', {}, `${name} `, el('strong', {}, access));
  tag.dataset.access = access;
  return tag;
}

/** The scope as a small tree, built from the choices. The page never looks at a disk. */
function renderScope(config: LaunchConfig): void {
  const scope = buildScope(config);
  byId('reach', HTMLUListElement).replaceChildren(
    ...scope.rows.map((row) => {
      const path = el('span', { className: 'path' }, row.label);
      path.toggleAttribute('data-typed', row.typed);
      const item = el(
        'li',
        {},
        el('span', { className: 'node' }, path, el('span', { className: 'what' }, row.detail)),
        el(
          'span',
          { className: 'access' },
          accessTag('Read', row.read),
          accessTag('Write', row.write),
        ),
      );
      item.dataset.kind = row.kind;
      item.dataset.depth = String(row.depth);
      return item;
    }),
  );
  const rules = scope.typedFileRules;
  byId('reach-shell', HTMLParagraphElement).textContent =
    scope.shell +
    (rules === 0
      ? ''
      : ` ${plural(rules, 'rule')} of your own on files ${rules === 1 ? 'applies' : 'apply'} too, and ${rules === 1 ? 'is' : 'are'} not drawn here.`);
}

const plural = (count: number, word: string): string =>
  `${String(count)} ${word}${count === 1 ? '' : 's'}`;

function docsLink(entry: CatalogEntry): HTMLElement {
  const link = el('a', { href: entry.sources[0].url, className: 'docs' }, 'docs');
  link.setAttribute('aria-label', `docs: ${entry.label}`);
  return link;
}

/** Under the cards: what the chosen mode changes, in answer to the reason written on it. */
function showReason(mode: PermissionMode): void {
  const swap = SWAPS.find((entry) => entry.mode === mode);
  const label = PERMISSION_MODES.find((entry) => entry.value === mode)?.label ?? mode;
  const answer = byId('reason-answer', HTMLParagraphElement);
  const text = swap ? `${label}. ${swap.guardrail}` : '';
  // Only when it changes: this line is announced to screen readers.
  if (answer.textContent === text) return;
  answer.replaceChildren(...(swap ? [el('strong', {}, `${label}.`), ` ${swap.guardrail}`] : []));
}

function renderModels(): void {
  select('model').append(
    el('option', { value: 'account' }, 'Account default'),
    ...MODEL_CHOICES.map((entry) => el('option', { value: entry.value }, entry.label)),
    el('option', { value: 'custom' }, 'Other, by full name'),
  );
}

function renderCatalog(): void {
  byId('catalog-intro', HTMLParagraphElement).textContent =
    `Every option this page writes, checked on ${CHECKED_ON} against the official docs and Claude Code ${CHECKED_CLI_VERSION}. Risk levels are C-Launcher’s own reading, not an official rating.`;
  byId('catalog-list', HTMLDivElement).append(...CATALOG.map(catalogItem));
}

function catalogItem(entry: CatalogEntry): HTMLElement {
  const list = el('dl');
  const row = (name: string, ...content: (Node | string)[]): void => {
    list.append(el('dt', {}, name), el('dd', {}, ...content));
  };
  row('Does', entry.summary);
  if (entry.flag !== undefined) {
    row('Flag', el('code', {}, [entry.flag, entry.value].filter(Boolean).join(' ')));
  }
  if (entry.settingsKey !== undefined) row('Settings key', el('code', {}, entry.settingsKey));
  row('Risk', entry.risk.why);
  row('Limits', entry.constraints.join(' '));
  row('Versions', entry.versions.note);
  row(
    'Sources',
    ...entry.sources.flatMap((source, index) => [
      index === 0 ? '' : ', ',
      el('a', { href: source.url }, source.title),
    ]),
  );
  row('Checked', entry.verifiedOn);
  return el(
    'details',
    {},
    el('summary', {}, el('strong', {}, entry.label), ' ', riskTag(entry.risk.level)),
    list,
  );
}

function readForm(): LaunchConfig {
  const data = new FormData(form);
  const mode = PERMISSION_MODES.find((entry) => entry.value === data.get('mode'));
  const model = select('model').value;
  const alias = MODEL_CHOICES.find((entry) => entry.value === model);
  const methods: readonly Method[] = ['flags', 'file', 'inline'];
  return {
    mode: mode?.value ?? DEFAULT_CONFIG.mode,
    bypassAccepted: input('bypassAccepted').checked,
    model: alias?.value ?? (model === 'custom' ? 'custom' : 'account'),
    customModel: input('customModel').value,
    denyPresets: DENY_PRESETS.map(({ id }) => id).filter((id) => data.getAll('deny').includes(id)),
    denyTyped: textarea('denyTyped').value,
    folders:
      FOLDER_LIMITS.find(({ id }) => id === data.get('folders'))?.id ?? DEFAULT_CONFIG.folders,
    extraFolders: textarea('extraFolders').value,
    launchFolder: input('launchFolder').value,
    sandbox: input('sandbox').checked,
    sandboxStrict: input('sandboxStrict').checked,
    sandboxAutoAllow: input('sandboxAutoAllow').checked,
    sandboxSites: textarea('sandboxSites').value,
    sandboxOnlySites: input('sandboxOnlySites').checked,
    remote: input('remote').checked,
    remoteName: input('remoteName').value,
    method: methods.find((method) => method === data.get('method')) ?? DEFAULT_CONFIG.method,
    filePath: input('filePath').value,
    shell: data.get('shell') === 'powershell' ? 'powershell' : 'posix',
    version: input('version').value,
  };
}

function renderProblems(result: LaunchResult): void {
  const fields: readonly Field[] = [
    'bypassAccepted',
    'denyTyped',
    'launchFolder',
    'extraFolders',
    'sandbox',
    'sandboxSites',
    'customModel',
    'remoteName',
    'method',
    'filePath',
  ];
  for (const field of fields) {
    const message = result.problems.find((problem) => problem.field === field)?.message ?? '';
    const box = byId(`${field}-error`, HTMLParagraphElement);
    if (box.textContent !== message) box.textContent = message;
    if (field !== 'method') {
      byId(field, HTMLElement).setAttribute('aria-invalid', String(message !== ''));
    }
  }
}

/** One span per option. Those that were not in the command shown before are marked. */
function commandNodes(
  segments: readonly string[],
  before: readonly string[] | undefined,
  prefix?: string,
): (Node | string)[] {
  const start: (Node | string)[] = [];
  if (prefix !== undefined) {
    const part = el('span', { className: 'part' }, prefix);
    if (before !== undefined && !before.includes(prefix)) part.classList.add('fresh');
    start.push(part, ' ');
  }
  return start.concat(commandNodes0(segments, before));
}

function commandNodes0(
  segments: readonly string[],
  before: readonly string[] | undefined,
): (Node | string)[] {
  return segments.flatMap((segment, index) => {
    if (index === 0) return [segment];
    const flag = /^--[A-Za-z-]+/.exec(segment)?.[0] ?? '';
    const part = el(
      'span',
      { className: 'part' },
      el('span', { className: 'flag' }, flag),
      segment.slice(flag.length),
    );
    if (before !== undefined && !before.includes(segment)) part.classList.add('fresh');
    return [' ', part];
  });
}

/** The choices in a few words, above the command. It states them; it does not rate them. */
function renderSummary(config: LaunchConfig): void {
  const mode = PERMISSION_MODES.find((entry) => entry.value === config.mode);
  const model = MODEL_CHOICES.find((entry) => entry.value === config.model);
  const rules = denyRules(config.denyPresets, config.denyTyped, config.shell).length;
  const item = (text: string, level?: RiskLevel, off = false): HTMLElement => {
    const element = el('li', {}, text);
    if (level !== undefined) element.dataset.level = level;
    element.toggleAttribute('data-off', off);
    return element;
  };
  byId('posture', HTMLUListElement).replaceChildren(
    item(mode?.label ?? config.mode, mode?.risk.level),
    rules > 0 ? item(plural(rules, 'deny rule')) : item('No deny rules', undefined, true),
    ...(config.folders === 'any'
      ? []
      : [item(`Folder limit, ${config.folders === 'all' ? 'reads and writes' : 'writes'}`)]),
    config.sandbox
      ? item(config.sandboxStrict ? 'Sandbox, strict' : 'Sandbox')
      : item('No sandbox', undefined, true),
    ...(model ? [item(model.label)] : config.model === 'custom' ? [item('Custom model')] : []),
    ...(config.remote ? [item('Remote Control')] : []),
  );
  for (const [id, count] of presetCounts) {
    count.textContent = plural(denyRules([id], '', config.shell).length, 'rule');
  }
}

function openTerminal(open: boolean): void {
  terminal.toggleAttribute('data-open', open);
  toggle.setAttribute('aria-expanded', String(open));
  toggle.textContent = open ? 'Less' : 'More';
  measureCommand();
}

/** Whether the docked command is cut short: only then is there more to show on a wide screen. */
function measureCommand(): void {
  if (terminal.hasAttribute('data-open')) return;
  terminal.toggleAttribute(
    'data-long',
    commandBox.scrollHeight > commandBox.clientHeight + 1 ||
      commandBox.scrollWidth > commandBox.clientWidth + 1,
  );
}

/** One message at the top of the window. A brief one fades; one that asks for a key stays. */
function say(text: string, brief = true): void {
  status.textContent = text;
  status.toggleAttribute('data-brief', false);
  if (text === '' || !brief) return;
  // Reading the box restarts the fade when the same message is said twice.
  status.getBoundingClientRect();
  status.toggleAttribute('data-brief', true);
}

/** From the docked command to what it needs: the notes, or the setting to fix. */
function renderNotesLink(result: LaunchResult): void {
  const problem = result.problems.at(0);
  notesLink.toggleAttribute('data-fix', problem !== undefined);
  if (problem !== undefined) {
    notesLink.href = `#${problem.field === 'method' ? 'method-title' : problem.field}`;
    notesLink.textContent = 'Show what to fix';
    notesLink.dataset.level = 'high';
    return;
  }
  const level = (['high', 'caution', 'info'] as const).find((wanted) =>
    result.notes.some((note) => note.level === wanted),
  );
  notesLink.href = '#notes-title';
  notesLink.textContent = [NOTE_LABEL[level ?? 'info'], plural(result.notes.length, 'note')]
    .filter((part) => part !== '')
    .join(' · ');
  notesLink.dataset.level = level ?? 'info';
}

let current: LaunchResult = generate(DEFAULT_CONFIG);
let shownSegments: readonly string[] | undefined;
let shownMethod: Method | undefined;
let shownMode: PermissionMode | undefined;
const dockStart = byId('dock-start', HTMLDivElement);
/** Room the floating panel needs at the bottom of the window. */
const DOCK_ROOM = 176;
let placing = false;

function update(): void {
  const mode = new FormData(form).get('mode');
  // The confirmation is for one choice: leaving Bypass clears it.
  if (mode !== 'bypassPermissions') input('bypassAccepted').checked = false;

  const config = readForm();
  current = generate(config);
  const { output } = current;

  const bypassRow = byId('bypass-row', HTMLDivElement);
  bypassRow.hidden = config.mode !== 'bypassPermissions';
  // Bypass gives no command until its box is ticked: bring that box into view, once.
  if (config.mode === 'bypassPermissions' && shownMode !== config.mode) {
    bypassRow.scrollIntoView({ block: 'nearest' });
  }
  shownMode = config.mode;
  byId('custom-row', HTMLDivElement).hidden = config.model !== 'custom';
  byId('folders-row', HTMLDivElement).hidden = config.folders === 'any';
  byId('sandbox-row', HTMLDivElement).hidden = !config.sandbox;
  byId('remote-row', HTMLDivElement).hidden = !config.remote;
  byId('file-row', HTMLDivElement).hidden = config.method !== 'file';
  byId('model-help', HTMLSpanElement).textContent =
    MODEL_CHOICES.find((entry) => entry.value === config.model)?.summary ??
    (config.model === 'custom' ? 'Pins one exact version.' : ACCOUNT_MODEL_HELP);

  renderProblems(current);
  commandBox.replaceChildren(
    ...(output === undefined
      ? ['Fix the marked setting to get a command.']
      : commandNodes(output.segments, shownSegments, output.prefix)),
  );
  // The move to the launch folder counts as a piece: it is marked when it appears or changes.
  if (output) shownSegments = [...output.segments, ...(output.prefix ? [output.prefix] : [])];
  renderSummary(config);
  renderScope(config);
  showReason(config.mode);
  // The file is needed first when the command loads it: show it then.
  if (config.method !== shownMethod) {
    byId('json-card', HTMLDetailsElement).open = config.method === 'file';
    shownMethod = config.method;
  }
  renderNotesLink(current);
  byId('method-help', HTMLParagraphElement).textContent =
    config.method === 'file'
      ? 'The command loads this file. Download it under “Matching settings JSON” and save it at this path first.'
      : '';
  jsonBox.textContent = output?.json ?? 'Fix the marked setting to get the JSON.';
  for (const box of [commandBox, jsonBox]) {
    box.toggleAttribute('data-empty', output === undefined);
  }
  commandBox.dataset.shell = config.shell;
  for (const id of ['copy-command', 'save-command', 'copy-json', 'save-json']) {
    byId(id, HTMLButtonElement).disabled = output === undefined;
  }
  byId('json-help', HTMLParagraphElement).textContent =
    (config.method === 'file'
      ? 'The command loads this file.'
      : config.method === 'inline'
        ? 'Already inside the command, for reference.'
        : 'Not needed for this command. The same choices, if you prefer a settings file.') +
    (config.remote ? ' Remote Control is not in it: it stays a flag, for this session only.' : '') +
    (cleanPath(config.launchFolder) === ''
      ? ''
      : ' The launch folder is not in it: it is the first part of the command.') +
    (config.folders === 'all'
      ? ' An editor may underline blockReadsOutsideWorkingDirectories: the public schema did not list it yet when this was checked. Claude Code reads it.'
      : '');
  byId('notes', HTMLUListElement).replaceChildren(
    ...current.notes.map((note) => {
      const label = NOTE_LABEL[note.level];
      const item = el(
        'li',
        { className: 'note' },
        ...(label === '' ? [] : [el('strong', { className: 'level' }, label), ' ']),
        note.text,
      );
      item.dataset.level = note.level;
      return item;
    }),
  );
  say('');
  measureCommand();
  // A choice can make the page longer or shorter above the command.
  placeDockSoon();
}

/** Clipboard first, then the older way, then a selection the user can copy by hand. */
async function copy(text: string, box: HTMLElement, name: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
    say(`${name} copied.`);
    if (box === commandBox) {
      const button = byId('copy-command', HTMLButtonElement);
      button.toggleAttribute('data-done', true);
      setTimeout(() => {
        button.toggleAttribute('data-done', false);
      }, 1600);
    }
    return;
  } catch {
    // Not allowed here, or no clipboard API: fall through.
  }
  window.getSelection()?.selectAllChildren(box);
  let copied: boolean;
  try {
    // Deprecated, but the only fallback that works without a permission.
    // eslint-disable-next-line @typescript-eslint/no-deprecated
    copied = document.execCommand('copy');
  } catch {
    copied = false;
  }
  if (copied) say(`${name} copied.`);
  else say(`Copying is blocked here. The ${name} is selected: press Ctrl+C or ⌘C.`, false);
}

function download(text: string, filename: string, type: string): void {
  const url = URL.createObjectURL(new Blob([text], { type }));
  el('a', { href: url, download: filename }).click();
  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 10_000);
  say(`${filename} sent to your downloads.`);
}

function settingsFilename(): string {
  const name = input('filePath').value.trim().split(/[/\\]/).pop() ?? '';
  return readForm().method === 'file' && name.endsWith('.json') ? name : 'c-launcher.settings.json';
}

renderModes();
renderDenyPresets();
renderFolders();
renderModels();
renderCatalog();
input('filePath').value = DEFAULT_CONFIG.filePath;
// On the document: the terminal and method choices belong to the form but sit on the command.
document.addEventListener('input', update);
toggle.addEventListener('click', () => {
  openTerminal(!terminal.hasAttribute('data-open'));
});
terminal.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || !terminal.hasAttribute('data-open')) return;
  openTerminal(false);
  if (toggle.offsetParent !== null) toggle.focus();
});
form.addEventListener('submit', (event) => {
  event.preventDefault();
});
byId('copy-command', HTMLButtonElement).addEventListener('click', () => {
  if (current.output) void copy(current.output.command, commandBox, 'Command');
});
byId('copy-json', HTMLButtonElement).addEventListener('click', () => {
  if (current.output) void copy(current.output.json, jsonBox, 'JSON');
});
byId('save-command', HTMLButtonElement).addEventListener('click', () => {
  if (current.output)
    download(`${current.output.command}\n`, 'c-launcher-command.txt', 'text/plain');
});
byId('save-json', HTMLButtonElement).addEventListener('click', () => {
  if (current.output) download(current.output.json, settingsFilename(), 'application/json');
});
update();

// The command floats at the bottom of the window until the page reaches its place in step 3.
// The mark sits above it, so the panel can grow there without moving the mark. Its position is
// read on each scroll, not watched: a jump across it, such as Home, would go unseen.
function placeDock(): void {
  placing = false;
  const docked = dockStart.getBoundingClientRect().top > window.innerHeight - DOCK_ROOM;
  if (docked === terminal.hasAttribute('data-stuck')) return;
  terminal.toggleAttribute('data-stuck', docked);
  if (docked) measureCommand();
  else openTerminal(false);
}
function placeDockSoon(): void {
  if (placing) return;
  placing = true;
  requestAnimationFrame(placeDock);
}
window.addEventListener('scroll', placeDockSoon, { passive: true });
window.addEventListener('resize', placeDockSoon);
placeDock();

window.addEventListener('resize', measureCommand);

// Light or dark follows the system. The button switches it for this visit: nothing is stored.
const root = document.documentElement;
const themeButton = byId('theme', HTMLButtonElement);
const prefersDark = window.matchMedia('(prefers-color-scheme: dark)');
const shownTheme = (): 'light' | 'dark' =>
  root.dataset.theme === 'light' || root.dataset.theme === 'dark'
    ? root.dataset.theme
    : prefersDark.matches
      ? 'dark'
      : 'light';
function nameTheme(): void {
  const label = `Switch to ${shownTheme() === 'dark' ? 'light' : 'dark'} theme`;
  themeButton.setAttribute('aria-label', label);
  themeButton.title = label;
}
themeButton.addEventListener('click', () => {
  root.dataset.theme = shownTheme() === 'dark' ? 'light' : 'dark';
  nameTheme();
});
prefersDark.addEventListener('change', nameTheme);
nameTheme();

/** A link to a folded section opens it. */
function openTarget(hash: string): void {
  if (hash.length < 2) return;
  const target = document.getElementById(hash.slice(1));
  if (target instanceof HTMLDetailsElement) target.open = true;
}
document.addEventListener('click', (event) => {
  const link = event.target instanceof Element ? event.target.closest('a[href^="#"]') : null;
  if (link instanceof HTMLAnchorElement) openTarget(link.hash);
});
openTarget(window.location.hash);
