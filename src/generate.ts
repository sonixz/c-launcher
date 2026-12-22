/** From a set of choices to a command, the matching JSON and what to know about them. */

import {
  AUTO_IS_BUILT_IN_DEFAULT_SINCE,
  CHECKED_CLI_VERSION,
  MODEL_CHOICES,
  PERMISSION_MODES,
  REMOTE_CONTROL,
  SETTINGS_FLAG,
  type CatalogEntry,
  type ModelAlias,
  type PermissionMode,
} from './catalog';
import { argProblem, quoteArg, quotePath, type Shell } from './shell';

export type Method = 'flags' | 'file' | 'inline';

export interface LaunchConfig {
  readonly mode: PermissionMode;
  readonly bypassAccepted: boolean;
  readonly model: ModelAlias | 'account' | 'custom';
  readonly customModel: string;
  readonly remote: boolean;
  readonly remoteName: string;
  readonly method: Method;
  readonly filePath: string;
  readonly shell: Shell;
  /** What `claude --version` printed; empty when unknown. */
  readonly version: string;
}

export const DEFAULT_CONFIG: LaunchConfig = {
  mode: 'default',
  bypassAccepted: false,
  model: 'account',
  customModel: '',
  remote: false,
  remoteName: '',
  method: 'flags',
  filePath: './c-launcher.settings.json',
  shell: 'posix',
  version: '',
};

export interface ClaudeSettings {
  readonly $schema: string;
  readonly model?: string;
  readonly permissions: { readonly defaultMode: PermissionMode };
}

export type Field = 'bypassAccepted' | 'customModel' | 'remoteName' | 'method' | 'filePath';

export interface Problem {
  readonly field: Field;
  readonly message: string;
}

export interface Note {
  readonly level: 'info' | 'caution' | 'high';
  readonly text: string;
}

export interface LaunchOutput {
  readonly command: string;
  readonly json: string;
}

export interface LaunchResult {
  /** Missing while there are problems: nothing half-valid can be copied. */
  readonly output?: LaunchOutput;
  readonly problems: readonly Problem[];
  readonly notes: readonly Note[];
}

export const SETTINGS_SCHEMA = 'https://json.schemastore.org/claude-code-settings.json';
const MODEL_NAME = /^[A-Za-z0-9][A-Za-z0-9._:/@[\]-]*$/;

function chosenModel(config: LaunchConfig): string | undefined {
  if (config.model === 'account') return undefined;
  return config.model === 'custom' ? config.customModel.trim() : config.model;
}

function findProblems(config: LaunchConfig): Problem[] {
  const problems: Problem[] = [];
  if (config.mode === 'bypassPermissions' && !config.bypassAccepted) {
    problems.push({
      field: 'bypassAccepted',
      message: 'Confirm you will run this in an isolated container or VM, or pick another mode.',
    });
  }
  if (config.model === 'custom' && !MODEL_NAME.test(config.customModel.trim())) {
    problems.push({
      field: 'customModel',
      message: 'Type a full model name, such as claude-opus-5-6. No spaces.',
    });
  }
  if (config.remote) {
    const message = argProblem(config.remoteName.trim(), config.shell);
    if (message !== undefined) problems.push({ field: 'remoteName', message });
  }
  if (config.method === 'inline' && config.shell === 'powershell') {
    problems.push({
      field: 'method',
      message: 'Inline JSON is not reliable in PowerShell. Use flags or a settings file.',
    });
  }
  if (config.method === 'file') {
    const message = pathProblem(config.filePath.trim(), config.shell);
    if (message !== undefined) problems.push({ field: 'filePath', message });
  }
  return problems;
}

function pathProblem(path: string, shell: Shell): string | undefined {
  if (path === '') return 'Type the path of the settings file.';
  if (path.startsWith('{')) return 'Type a path here. For JSON, choose “Inline JSON”.';
  if (/[/\\]$/.test(path)) return 'Type the path of a file, not of a folder.';
  if (shell === 'powershell' && path.startsWith('~')) {
    return 'Type the full path: PowerShell may not expand “~”.';
  }
  return argProblem(path, shell);
}

export function buildSettings(config: LaunchConfig): ClaudeSettings {
  const model = chosenModel(config);
  return {
    $schema: SETTINGS_SCHEMA,
    ...(model === undefined ? {} : { model }),
    permissions: { defaultMode: config.mode },
  };
}

function buildCommand(config: LaunchConfig, settings: ClaudeSettings): string {
  const { shell } = config;
  const parts = ['claude'];
  // Remote Control comes first: its name is optional, so a prompt typed after the
  // command would be read as the name if this flag were last.
  if (config.remote) {
    parts.push('--remote-control');
    const name = config.remoteName.trim();
    if (name !== '') parts.push(quoteArg(name, shell));
  }
  if (config.method === 'flags') {
    if (settings.model !== undefined) parts.push('--model', quoteArg(settings.model, shell));
    parts.push('--permission-mode', config.mode);
  } else if (config.method === 'file') {
    parts.push('--settings', quotePath(config.filePath.trim(), shell));
  } else {
    const { model, permissions } = settings;
    parts.push('--settings', quoteArg(JSON.stringify({ model, permissions }), shell));
  }
  return parts.join(' ');
}

export type Version = readonly [number, number, number];

export function parseVersion(text: string): Version | undefined {
  const match = /^\s*v?(\d{1,6})\.(\d{1,6})\.(\d{1,6})(?![\d.])/.exec(text);
  return match ? [Number(match[1]), Number(match[2]), Number(match[3])] : undefined;
}

export function isOlder(version: Version, than: Version): boolean {
  const index = version.findIndex((part, i) => part !== than[i]);
  return index !== -1 && (version[index] ?? 0) < (than[index] ?? 0);
}

function entriesInUse(config: LaunchConfig): CatalogEntry[] {
  const entries: (CatalogEntry | undefined)[] = [
    PERMISSION_MODES.find((entry) => entry.value === config.mode),
    MODEL_CHOICES.find((entry) => entry.value === config.model),
    config.remote ? REMOTE_CONTROL : undefined,
    config.method === 'flags' ? undefined : SETTINGS_FLAG,
  ];
  return entries.filter((entry) => entry !== undefined);
}

function versionNotes(config: LaunchConfig): Note[] {
  if (config.version.trim() === '') return [];
  const version = parseVersion(config.version);
  if (version === undefined) {
    return [
      { level: 'caution', text: 'Version not recognized. Paste what claude --version prints.' },
    ];
  }
  const notes: Note[] = [];
  for (const entry of entriesInUse(config)) {
    const min = entry.versions.min === undefined ? undefined : parseVersion(entry.versions.min);
    if (min !== undefined && isOlder(version, min)) {
      notes.push({
        level: 'caution',
        text: `${entry.label} needs Claude Code ${min.join('.')} or later. Run claude update.`,
      });
    }
  }
  const checked = parseVersion(CHECKED_CLI_VERSION);
  if (checked !== undefined && isOlder(checked, version)) {
    notes.push({
      level: 'info',
      text: `Your version is newer than the one checked here (${CHECKED_CLI_VERSION}). Options may have changed.`,
    });
  } else if (notes.length === 0) {
    notes.push({
      level: 'info',
      text: 'No documented minimum rules out your version. Options without a documented minimum are marked in the catalog.',
    });
  }
  return notes;
}

function buildNotes(config: LaunchConfig): Note[] {
  const notes: Note[] = [];
  const mode = PERMISSION_MODES.find((entry) => entry.value === config.mode);
  if (mode !== undefined && mode.risk.level !== 'low') {
    notes.push({ level: mode.risk.level, text: `${mode.label}: ${mode.risk.why}` });
  }
  // Low risk is not “no surprise”: Plan and Don't ask each have one to know about.
  if (mode?.risk.level === 'low' && config.mode !== 'default') {
    notes.push({ level: 'info', text: `${mode.label}: ${mode.constraints[0]}` });
  }
  if (config.mode === 'default') {
    notes.push({
      level: 'info',
      text: `The mode is written out because a bare “claude” starts in Auto since ${AUTO_IS_BUILT_IN_DEFAULT_SINCE}.`,
    });
  }
  if (config.mode === 'auto' && config.model === 'haiku') {
    notes.push({
      level: 'info',
      text: 'Auto supports Haiku 5.5. Where “haiku” means Haiku 4.5, the session starts in Manual.',
    });
  }
  if (config.method === 'file') {
    notes.push({
      level: 'info',
      text: 'Download the JSON and put it at the path in the command first. A path starting with “./” is relative to the folder you launch from.',
    });
  }
  if (config.method !== 'flags') {
    notes.push({
      level: 'info',
      text: 'These settings apply to one session. Managed settings from an organization still win.',
    });
  }
  if (config.remote) {
    notes.push({ level: 'caution', text: `Remote Control: ${REMOTE_CONTROL.risk.why}` });
  }
  return [...notes, ...versionNotes(config)];
}

export function generate(config: LaunchConfig): LaunchResult {
  const problems = findProblems(config);
  const notes = buildNotes(config);
  if (problems.length > 0) return { problems, notes };
  const settings = buildSettings(config);
  return {
    output: {
      command: buildCommand(config, settings),
      json: `${JSON.stringify(settings, null, 2)}\n`,
    },
    problems,
    notes,
  };
}
