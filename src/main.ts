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
import { DENY_PRESETS, denyRules, type DenyPresetId } from './rules';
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
const status = byId('status', HTMLParagraphElement);
const terminal = byId('output', HTMLElement);
const toggle = byId('term-toggle', HTMLButtonElement);
const input = (id: string): HTMLInputElement => byId(id, HTMLInputElement);
const select = (id: string): HTMLSelectElement => byId(id, HTMLSelectElement);
const textarea = (id: string): HTMLTextAreaElement => byId(id, HTMLTextAreaElement);

function renderModes(): void {
  byId('modes', HTMLDivElement).append(
    ...PERMISSION_MODES.map((entry) => {
      const option = el(
        'div',
        { className: 'option' },
        el(
          'label',
          {},
          el('input', {
            type: 'radio',
            name: 'mode',
            value: entry.value,
            defaultChecked: entry.value === DEFAULT_CONFIG.mode,
          }),
          el(
            'span',
            {},
            el('strong', {}, entry.label),
            ' ',
            riskTag(entry.risk.level),
            el('span', { className: 'text' }, entry.summary),
          ),
        ),
        docsLink(entry),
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
      const count = el('span', { className: 'count' });
      presetCounts.set(preset.id, count);
      return el(
        'label',
        { className: 'option' },
        el('input', { type: 'checkbox', name: 'deny', value: preset.id }),
        el(
          'span',
          {},
          el('strong', {}, preset.label),
          el('span', { className: 'text' }, preset.help),
        ),
        count,
      );
    }),
  );
}

const plural = (count: number, word: string): string =>
  `${String(count)} ${word}${count === 1 ? '' : 's'}`;

function docsLink(entry: CatalogEntry): HTMLElement {
  const link = el('a', { href: entry.sources[0].url }, 'docs');
  link.setAttribute('aria-label', `docs: ${entry.label}`);
  return link;
}

/** The reasons to skip permissions, as buttons: each one picks the mode that answers it. */
function renderReasons(): void {
  byId('reasons', HTMLDivElement).append(
    ...SWAPS.map((swap) => {
      const button = el('button', { type: 'button', className: 'chip' }, `“${swap.reason}”`);
      button.dataset.mode = swap.mode;
      button.setAttribute('aria-pressed', 'false');
      button.addEventListener('click', () => {
        chooseMode(swap.mode);
      });
      return button;
    }),
  );
}

function showReason(mode: PermissionMode): void {
  const swap = SWAPS.find((entry) => entry.mode === mode);
  const label = PERMISSION_MODES.find((entry) => entry.value === mode)?.label ?? mode;
  for (const chip of document.querySelectorAll<HTMLElement>('#reasons .chip')) {
    chip.setAttribute('aria-pressed', String(chip.dataset.mode === mode));
  }
  const answer = byId('reason-answer', HTMLParagraphElement);
  const text = swap ? `→ ${label}. ${swap.guardrail}` : '';
  // Only when it changes: this line is announced to screen readers.
  if (answer.textContent === text) return;
  answer.replaceChildren(...(swap ? [el('strong', {}, `→ ${label}.`), ` ${swap.guardrail}`] : []));
}

function chooseMode(mode: PermissionMode): void {
  const radio = form.querySelector(`input[name="mode"][value="${mode}"]`);
  if (!(radio instanceof HTMLInputElement)) return;
  radio.checked = true;
  update();
  // Bypass gives no command until its box is ticked: bring that box into view.
  const target =
    mode === 'bypassPermissions' ? byId('bypass-row', HTMLDivElement) : radio.closest('.option');
  target?.scrollIntoView({ block: 'nearest' });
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
}

let current: LaunchResult = generate(DEFAULT_CONFIG);
let shownSegments: readonly string[] | undefined;
let shownMethod: Method | undefined;

function update(): void {
  const mode = new FormData(form).get('mode');
  // The confirmation is for one choice: leaving Bypass clears it.
  if (mode !== 'bypassPermissions') input('bypassAccepted').checked = false;

  const config = readForm();
  current = generate(config);
  const { output } = current;

  byId('bypass-row', HTMLDivElement).hidden = config.mode !== 'bypassPermissions';
  byId('custom-row', HTMLDivElement).hidden = config.model !== 'custom';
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
      : commandNodes(output.segments, shownSegments)),
  );
  if (output) shownSegments = output.segments;
  renderSummary(config);
  showReason(config.mode);
  // The file is needed first when the command loads it: show it then.
  if (config.method !== shownMethod) {
    byId('json-card', HTMLDetailsElement).open = config.method === 'file';
    shownMethod = config.method;
  }
  // A setting to fix on the command block must not stay folded away on a phone.
  if (current.problems.some(({ field }) => field === 'method' || field === 'filePath')) {
    openTerminal(true);
  }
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
    (config.remote ? ' Remote Control is not in it: it stays a flag, for this session only.' : '');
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
  status.textContent = '';
}

/** Clipboard first, then the older way, then a selection the user can copy by hand. */
async function copy(text: string, box: HTMLElement, name: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
    status.textContent = `${name} copied.`;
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
  status.textContent = copied
    ? `${name} copied.`
    : `Copying is blocked here. The ${name} is selected: press Ctrl+C or ⌘C.`;
}

function download(text: string, filename: string, type: string): void {
  const url = URL.createObjectURL(new Blob([text], { type }));
  el('a', { href: url, download: filename }).click();
  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 10_000);
  status.textContent = `${filename} sent to your downloads.`;
}

function settingsFilename(): string {
  const name = input('filePath').value.trim().split(/[/\\]/).pop() ?? '';
  return readForm().method === 'file' && name.endsWith('.json') ? name : 'c-launcher.settings.json';
}

renderModes();
renderDenyPresets();
renderModels();
renderCatalog();
renderReasons();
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
