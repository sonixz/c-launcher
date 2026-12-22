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
import { DENY_PRESETS } from './rules';
import { SWAPS } from './swaps';
import {
  DEFAULT_CONFIG,
  generate,
  type Field,
  type LaunchConfig,
  type LaunchResult,
  type Method,
} from './generate';

const RISK_LABEL: Record<RiskLevel, string> = {
  low: 'low risk',
  caution: 'caution',
  high: 'high risk',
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
const input = (id: string): HTMLInputElement => byId(id, HTMLInputElement);
const select = (id: string): HTMLSelectElement => byId(id, HTMLSelectElement);
const textarea = (id: string): HTMLTextAreaElement => byId(id, HTMLTextAreaElement);

function renderModes(): void {
  byId('modes', HTMLDivElement).append(
    ...PERMISSION_MODES.map((entry) =>
      el(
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
      ),
    ),
  );
}

function renderDenyPresets(): void {
  byId('deny-presets', HTMLDivElement).append(
    ...DENY_PRESETS.map((preset) =>
      el(
        'label',
        { className: 'option' },
        el('input', { type: 'checkbox', name: 'deny', value: preset.id }),
        el(
          'span',
          {},
          el('strong', {}, preset.label),
          el('span', { className: 'text' }, preset.help),
        ),
      ),
    ),
  );
}

function docsLink(entry: CatalogEntry): HTMLElement {
  const link = el('a', { href: entry.sources[0].url }, 'docs');
  link.setAttribute('aria-label', `docs: ${entry.label}`);
  return link;
}

function renderSwaps(): void {
  byId('swaps', HTMLUListElement).append(
    ...SWAPS.map((swap) => {
      const entry = PERMISSION_MODES.find(({ value }) => value === swap.mode);
      const button = el('button', { type: 'button' }, `Use ${entry?.label ?? swap.mode}`);
      button.addEventListener('click', () => {
        chooseMode(swap.mode);
      });
      // Bypass shows no command here: it has to be confirmed in the form.
      const { output } = generate({ ...DEFAULT_CONFIG, mode: swap.mode });
      return el(
        'li',
        {},
        el('h3', {}, `“${swap.reason}”`),
        ...(output ? [el('p', {}, el('code', {}, ...unbrokenFlags(output.command)))] : []),
        el('p', { className: 'text' }, swap.guardrail),
        button,
      );
    }),
  );
}

function chooseMode(mode: PermissionMode): void {
  const radio = form.querySelector(`input[name="mode"][value="${mode}"]`);
  if (!(radio instanceof HTMLInputElement)) return;
  radio.checked = true;
  update();
  radio.focus();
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
    shell: select('shell').value === 'powershell' ? 'powershell' : 'posix',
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

/** Same text, but a line never wraps inside an option name. */
function unbrokenFlags(command: string): (Node | string)[] {
  return command
    .split(/(--[a-z-]+)/)
    .map((part) => (part.startsWith('--') ? el('span', { className: 'flag' }, part) : part));
}

let current: LaunchResult = generate(DEFAULT_CONFIG);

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
  byId('model-help', HTMLParagraphElement).textContent =
    MODEL_CHOICES.find((entry) => entry.value === config.model)?.summary ??
    (config.model === 'custom' ? 'Pins one exact version.' : ACCOUNT_MODEL_HELP);

  renderProblems(current);
  commandBox.replaceChildren(
    ...(output === undefined
      ? ['Fix the marked setting to get a command.']
      : unbrokenFlags(output.command)),
  );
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
      const item = el('li', { className: 'note' }, note.text);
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
renderSwaps();
input('filePath').value = DEFAULT_CONFIG.filePath;
form.addEventListener('input', update);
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
