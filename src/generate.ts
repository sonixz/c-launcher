/** From a set of choices to a command, the matching JSON and what to know about them. */

import {
  ADDED_FOLDERS,
  AUTO_IS_BUILT_IN_DEFAULT_SINCE,
  CHECKED_CLI_VERSION,
  DENY_RULES,
  FOLDER_READS,
  FOLDER_WRITES,
  MODEL_CHOICES,
  PERMISSION_MODES,
  REMOTE_CONTROL,
  SANDBOX,
  SANDBOX_AUTO_ALLOW,
  SANDBOX_ONLY_SITES,
  SANDBOX_REQUIRED,
  SANDBOX_STRICT,
  SETTINGS_FLAG,
  type CatalogEntry,
  type ModelAlias,
  type PermissionMode,
} from './catalog';
import {
  cleanPath,
  denyRules,
  folderLines,
  folderProblem,
  launchProblem,
  lines,
  ruleProblem,
  siteProblem,
  type DenyPresetId,
  type FolderLimit,
} from './rules';
import { argProblem, quoteArg, quotePath, quotePowerShell, type Shell } from './shell';

export type Method = 'flags' | 'file' | 'inline';

export interface LaunchConfig {
  readonly mode: PermissionMode;
  readonly bypassAccepted: boolean;
  readonly model: ModelAlias | 'account' | 'custom';
  readonly customModel: string;
  readonly denyPresets: readonly DenyPresetId[];
  /** One rule per line, as typed. */
  readonly denyTyped: string;
  /** Where Claude's file tools may go: anywhere, or only the working folders. */
  readonly folders: FolderLimit;
  /** One folder per line, as typed. Read only when there is a limit. */
  readonly extraFolders: string;
  /** Where the command goes before it starts Claude; empty to start where the terminal is. */
  readonly launchFolder: string;
  readonly sandbox: boolean;
  readonly sandboxStrict: boolean;
  readonly sandboxAutoAllow: boolean;
  /** One site per line, as typed. */
  readonly sandboxSites: string;
  readonly sandboxOnlySites: boolean;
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
  denyPresets: [],
  denyTyped: '',
  folders: 'any',
  extraFolders: '',
  launchFolder: '',
  sandbox: false,
  sandboxStrict: true,
  sandboxAutoAllow: false,
  sandboxSites: '',
  sandboxOnlySites: false,
  remote: false,
  remoteName: '',
  method: 'flags',
  filePath: './c-launcher.settings.json',
  shell: 'posix',
  version: '',
};

export interface SandboxSettings {
  readonly enabled: true;
  readonly failIfUnavailable: true;
  readonly allowUnsandboxedCommands: boolean;
  readonly autoAllowBashIfSandboxed: boolean;
  readonly network?: {
    readonly allowedDomains?: readonly string[];
    readonly strictAllowlist?: true;
  };
}

export interface ClaudeSettings {
  readonly $schema: string;
  readonly model?: string;
  readonly permissions: {
    readonly defaultMode: PermissionMode;
    readonly deny?: readonly string[];
    readonly additionalDirectories?: readonly string[];
    readonly blockReadsOutsideWorkingDirectories?: true;
    readonly blockWritesOutsideWorkingDirectories?: true;
  };
  readonly sandbox?: SandboxSettings;
}

export type Field =
  | 'bypassAccepted'
  | 'denyTyped'
  | 'launchFolder'
  | 'extraFolders'
  | 'sandbox'
  | 'sandboxSites'
  | 'customModel'
  | 'remoteName'
  | 'method'
  | 'filePath';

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
  /** The move to the launch folder, when one is typed. It comes before the pieces. */
  readonly prefix?: string;
  /** The command cut at each option. With the prefix, joined with spaces, they give `command`. */
  readonly segments: readonly string[];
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
  const rule = firstProblem(
    lines(config.denyTyped),
    (text) =>
      ruleProblem(text) ?? (config.method === 'flags' ? argProblem(text, config.shell) : undefined),
  );
  if (rule !== undefined) problems.push({ field: 'denyTyped', message: rule });
  const launch = cleanPath(config.launchFolder);
  if (launch !== '') {
    const message = launchProblem(launch, config.shell, config.folders !== 'any');
    if (message !== undefined) problems.push({ field: 'launchFolder', message });
  }
  if (config.folders !== 'any') {
    const folder = firstProblem(folderLines(config.extraFolders), folderProblem);
    if (folder !== undefined) problems.push({ field: 'extraFolders', message: folder });
  }
  if (config.sandbox) {
    if (config.shell === 'powershell') {
      problems.push({
        field: 'sandbox',
        message:
          'The sandbox does not run on native Windows. Use Claude Code in WSL2 and choose bash as your terminal.',
      });
    }
    const site = firstProblem(lines(config.sandboxSites), siteProblem);
    if (site !== undefined) problems.push({ field: 'sandboxSites', message: site });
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
  if (config.method === 'flags' && config.shell === 'powershell' && config.folders !== 'any') {
    problems.push({
      field: 'method',
      message:
        'The folder limit has no flag, and inline JSON is not reliable in PowerShell. Choose “Settings file”.',
    });
  }
  if (config.method === 'file') {
    const message = pathProblem(config.filePath.trim(), config.shell);
    if (message !== undefined) problems.push({ field: 'filePath', message });
  }
  return problems;
}

/** The first bad line, quoted so it can be found, with what to do about it. */
function firstProblem(
  values: readonly string[],
  check: (value: string) => string | undefined,
): string | undefined {
  for (const value of values) {
    const message = check(value);
    if (message !== undefined) return `“${value}”: ${message}`;
  }
  return undefined;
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

function buildSandbox(config: LaunchConfig): SandboxSettings {
  const sites = [...new Set(lines(config.sandboxSites))];
  const network = {
    ...(sites.length === 0 ? {} : { allowedDomains: sites }),
    ...(config.sandboxOnlySites ? { strictAllowlist: true as const } : {}),
  };
  return {
    enabled: true,
    failIfUnavailable: true,
    allowUnsandboxedCommands: !config.sandboxStrict,
    autoAllowBashIfSandboxed: config.sandboxAutoAllow,
    ...(Object.keys(network).length === 0 ? {} : { network }),
  };
}

/** The other folders to keep open. None without a limit: the page only adds them to one. */
export function otherFolders(config: LaunchConfig): string[] {
  return config.folders === 'any' ? [] : [...new Set(folderLines(config.extraFolders))];
}

/**
 * The move to the launch folder. Claude must not start somewhere else when the folder is
 * missing: `&&` stops a POSIX line, `-ErrorAction Stop` a PowerShell one, which has no `&&`
 * before version 7.
 */
function launchPrefix(config: LaunchConfig): string | undefined {
  const launch = cleanPath(config.launchFolder);
  if (launch === '') return undefined;
  return config.shell === 'posix'
    ? `cd ${quotePath(launch, 'posix')} &&`
    : `Set-Location -LiteralPath ${quotePowerShell(launch)} -ErrorAction Stop;`;
}

/** The keys of the folder limit. They have no flag, so they always travel as JSON. */
function folderKeys(config: LaunchConfig): {
  blockReadsOutsideWorkingDirectories?: true;
  blockWritesOutsideWorkingDirectories?: true;
} {
  return {
    ...(config.folders === 'all' ? { blockReadsOutsideWorkingDirectories: true as const } : {}),
    ...(config.folders === 'any' ? {} : { blockWritesOutsideWorkingDirectories: true as const }),
  };
}

export function buildSettings(config: LaunchConfig): ClaudeSettings {
  const model = chosenModel(config);
  const deny = denyRules(config.denyPresets, config.denyTyped, config.shell);
  const folders = otherFolders(config);
  return {
    $schema: SETTINGS_SCHEMA,
    ...(model === undefined ? {} : { model }),
    permissions: {
      defaultMode: config.mode,
      ...(deny.length === 0 ? {} : { deny }),
      ...(folders.length === 0 ? {} : { additionalDirectories: folders }),
      ...folderKeys(config),
    },
    ...(config.sandbox ? { sandbox: buildSandbox(config) } : {}),
  };
}

/** One piece per option, with its values: the page shows which piece a choice changed. */
function buildSegments(config: LaunchConfig, settings: ClaudeSettings): string[] {
  const { shell } = config;
  const segments = ['claude'];
  const add = (...words: string[]): void => {
    segments.push(words.join(' '));
  };
  // Remote Control comes first: its name is optional, so a prompt typed after the
  // command would be read as the name if this flag were last.
  if (config.remote) {
    const name = config.remoteName.trim();
    add('--remote-control', ...(name === '' ? [] : [quoteArg(name, shell)]));
  }
  if (config.method === 'flags') {
    const { deny, additionalDirectories } = settings.permissions;
    // The sandbox and the folder limit have no flag. The rules go with the sandbox,
    // because it takes its blocked paths from settings.
    const permissions = {
      ...(deny && settings.sandbox ? { deny } : {}),
      ...folderKeys(config),
    };
    const extra = {
      ...(Object.keys(permissions).length === 0 ? {} : { permissions }),
      ...(settings.sandbox ? { sandbox: settings.sandbox } : {}),
    };
    if (Object.keys(extra).length > 0) add('--settings', quoteArg(JSON.stringify(extra), shell));
    if (settings.model !== undefined) add('--model', quoteArg(settings.model, shell));
    // These two take several values, so neither is last: a prompt typed after the command
    // would become a folder or a rule.
    if (additionalDirectories !== undefined) {
      add('--add-dir', ...additionalDirectories.map((path) => quotePath(path, shell)));
    }
    if (deny !== undefined && settings.sandbox === undefined) {
      add('--disallowedTools', ...deny.map((rule) => quoteArg(rule, shell)));
    }
    add('--permission-mode', config.mode);
  } else if (config.method === 'file') {
    add('--settings', quotePath(config.filePath.trim(), shell));
  } else {
    add('--settings', quoteArg(JSON.stringify({ ...settings, $schema: undefined }), shell));
  }
  return segments;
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

function usesRules(config: LaunchConfig): boolean {
  return config.denyPresets.length > 0 || lines(config.denyTyped).length > 0;
}

/** What the chosen guardrails leave open. */
function guardrailNotes(config: LaunchConfig): Note[] {
  const notes: Note[] = [];
  const rules = denyRules(config.denyPresets, config.denyTyped, config.shell);
  if (rules.some((rule) => /^(Bash|PowerShell)\(/.test(rule))) {
    notes.push({
      level: 'info',
      text: 'Command rules match what Claude writes: “rm x” is refused, “/bin/rm x” is not. They catch habits, not every way around.',
    });
  }
  if (!config.sandbox && rules.some((rule) => /^(Read|Edit)\(/.test(rule))) {
    notes.push({
      level: 'caution',
      text: 'File rules cover Claude’s file tools and commands such as cat. A script can still open the file, unless you turn the sandbox on.',
    });
  }
  notes.push(...folderNotes(config));
  if (cleanPath(config.launchFolder) !== '') {
    notes.push({
      level: 'info',
      text: 'The command goes to your launch folder first, and stops there if the folder does not exist. After Claude exits, your terminal is still in that folder.',
    });
  }
  if (!config.sandbox) return notes;
  notes.push(
    {
      level: 'caution',
      text: 'The sandbox limits shell commands only, not Claude’s file and web tools, hooks or MCP servers. The docs say it is not a security boundary.',
    },
    {
      level: 'info',
      text: 'On Linux and WSL2, install bubblewrap and socat first. If the sandbox cannot run, Claude Code refuses to start.',
    },
  );
  if (config.denyPresets.includes('home-credentials')) {
    notes.push({
      level: 'info',
      text: 'Sandboxed commands cannot read those credentials either, so git, npm or cloud commands may fail to sign in.',
    });
  }
  if (!config.sandboxStrict) {
    notes.push({
      level: 'caution',
      text:
        config.mode === 'bypassPermissions'
          ? 'In Bypass, Claude can run a command outside the sandbox without asking you.'
          : 'Claude can ask to run a command outside the sandbox. Your mode and rules decide.',
    });
  }
  if (config.sandboxAutoAllow) {
    notes.push(
      config.mode === 'auto' || config.mode === 'plan'
        ? {
            level: 'info',
            text: 'Fewer prompts for sandboxed commands has no effect in this mode.',
          }
        : { level: 'caution', text: `Sandboxed commands: ${SANDBOX_AUTO_ALLOW.risk.why}` },
    );
  }
  if (config.sandboxOnlySites && lines(config.sandboxSites).length === 0) {
    notes.push({
      level: 'info',
      text: 'No site is allowed, so shell commands that need the network will fail, such as npm install.',
    });
  }
  if (!config.sandboxOnlySites && config.mode === 'bypassPermissions') {
    notes.push({
      level: 'caution',
      text: 'In Bypass, sandboxed commands reach any site without asking. Refuse every other site to stop that.',
    });
  }
  return notes;
}

/** What happens to a shell command that reads outside, which depends on who answers prompts. */
function readQuestions(mode: PermissionMode): string {
  const command =
    'With reads limited, a shell command that reads outside your folders, or that Claude Code cannot check, such as inline code or a subshell,';
  if (mode === 'dontAsk') return `${command} is refused: Don’t ask never asks.`;
  if (mode === 'auto') return `${command} goes to Auto’s classifier or asks you first.`;
  return `${command} asks you first${mode === 'bypassPermissions' ? ', even in Bypass' : ''}.`;
}

/** What the folder limit leaves open, which depends on the sandbox. */
function folderNotes(config: LaunchConfig): Note[] {
  if (config.folders === 'any') return [];
  const reads = config.folders === 'all';
  const notes: Note[] = [];
  if (config.sandbox) {
    notes.push({
      level: 'info',
      text: reads
        ? 'With the folder limit, sandboxed commands also lose your home folder and mounted drives, except your working folders. The rest of the disk stays readable to them. MCP tools and hooks are not limited.'
        : 'Folder limit and sandbox: file tools and sandboxed commands write only in your working folders and a few temp folders. MCP tools and hooks are not limited.',
    });
  } else {
    notes.push({
      level: 'caution',
      text: `The folder limit holds Claude’s file tools only. Shell commands, MCP tools and hooks can still ${reads ? 'read and write' : 'write'} elsewhere. ${
        config.shell === 'powershell'
          ? 'The sandbox, which limits shell commands, does not run on native Windows.'
          : 'Turn on the sandbox to limit shell commands too.'
      }`,
    });
    if (reads) notes.push({ level: 'info', text: readQuestions(config.mode) });
  }
  if (otherFolders(config).length > 0) {
    notes.push({
      level: 'info',
      text: 'Other folders: a path that is not an existing folder is left out and Claude Code still starts, so check each one. Written in a project’s .claude/settings.json, they would not count for the limit.',
    });
  }
  return notes;
}

function entriesInUse(config: LaunchConfig): CatalogEntry[] {
  const entries: (CatalogEntry | undefined)[] = [
    PERMISSION_MODES.find((entry) => entry.value === config.mode),
    MODEL_CHOICES.find((entry) => entry.value === config.model),
    usesRules(config) ? DENY_RULES : undefined,
    ...(config.sandbox
      ? [
          SANDBOX,
          SANDBOX_REQUIRED,
          config.sandboxStrict ? SANDBOX_STRICT : undefined,
          config.sandboxOnlySites ? SANDBOX_ONLY_SITES : undefined,
        ]
      : []),
    config.folders === 'any' ? undefined : FOLDER_WRITES,
    config.folders === 'all' ? FOLDER_READS : undefined,
    otherFolders(config).length > 0 ? ADDED_FOLDERS : undefined,
    config.remote ? REMOTE_CONTROL : undefined,
    config.method === 'flags' && !config.sandbox && config.folders === 'any'
      ? undefined
      : SETTINGS_FLAG,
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
  notes.push(...guardrailNotes(config));
  if (config.method === 'file') {
    notes.push({
      level: 'info',
      text: 'Download the JSON and put it at the path in the command first. A path starting with “./” is relative to the folder you launch from.',
    });
  }
  if (config.method !== 'flags' || config.sandbox) {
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
  const segments = buildSegments(config, settings);
  const prefix = launchPrefix(config);
  return {
    output: {
      command: [...(prefix === undefined ? [] : [prefix]), ...segments].join(' '),
      ...(prefix === undefined ? {} : { prefix }),
      segments,
      json: `${JSON.stringify(settings, null, 2)}\n`,
    },
    problems,
    notes,
  };
}
