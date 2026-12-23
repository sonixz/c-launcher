/**
 * The catalog: every Claude Code option C-Launcher knows, with its source.
 * Nothing goes in without an official page that documents it and a check date.
 */

export type RiskLevel = 'low' | 'caution' | 'high';
export type CatalogGroup = 'permission-mode' | 'model' | 'guardrail' | 'session' | 'delivery';

export interface CatalogSource {
  readonly title: string;
  readonly url: string;
}

export interface CatalogEntry {
  readonly id: string;
  readonly group: CatalogGroup;
  readonly label: string;
  /** The value Claude Code expects, when the option takes one from a list. */
  readonly value?: string;
  readonly summary: string;
  readonly flag?: string;
  readonly settingsKey?: string;
  /** C-Launcher's own reading of the docs, not an official rating. */
  readonly risk: { readonly level: RiskLevel; readonly why: string };
  readonly constraints: readonly string[];
  /** `min` only when an official page states it. Otherwise the note says what is known. */
  readonly versions: { readonly min?: string; readonly note: string };
  readonly sources: readonly [CatalogSource, ...CatalogSource[]];
  readonly verifiedOn: string;
}

/** The CLI version installed when the entries below were checked. */
export const CHECKED_CLI_VERSION = '2.1.357';
export const CHECKED_ON = '2026-12-23';
/** From this version a bare `claude` starts in auto mode in a terminal. */
export const AUTO_IS_BUILT_IN_DEFAULT_SINCE = '2.1.283';

const DOCS = 'https://code.claude.com/docs/en';
const MODES: CatalogSource = { title: 'Permission modes', url: `${DOCS}/permission-modes` };
const modeSource = (anchor: string): CatalogSource => ({
  title: MODES.title,
  url: `${MODES.url}#${anchor}`,
});
const CLI: CatalogSource = { title: 'CLI reference', url: `${DOCS}/cli-reference` };
const MODELS: CatalogSource = { title: 'Model configuration', url: `${DOCS}/model-config` };
const REMOTE: CatalogSource = { title: 'Remote Control', url: `${DOCS}/remote-control` };
const SETTINGS: CatalogSource = { title: 'Settings', url: `${DOCS}/settings` };
const CHANGELOG: CatalogSource = { title: 'Changelog', url: `${DOCS}/changelog` };

const PERMISSIONS = `${DOCS}/permissions`;
const SANDBOX_SETUP = `${DOCS}/sandbox-setup`;
const SANDBOX_REFERENCE: CatalogSource = {
  title: 'Sandboxing reference',
  url: `${DOCS}/sandbox-reference`,
};
const SETTINGS_REFERENCE: CatalogSource = {
  title: 'Settings reference',
  url: `${DOCS}/settings-reference`,
};

const NO_MIN = 'No minimum version is documented.';

const mode = {
  group: 'permission-mode',
  flag: '--permission-mode',
  settingsKey: 'permissions.defaultMode',
  verifiedOn: CHECKED_ON,
} as const;

const model = {
  group: 'model',
  flag: '--model',
  settingsKey: 'model',
  verifiedOn: CHECKED_ON,
} as const;

export const PERMISSION_MODES = [
  {
    ...mode,
    id: 'mode-default',
    label: 'Manual',
    value: 'default',
    summary: 'Asks you before most edits, shell commands and network access.',
    risk: { level: 'low', why: 'You approve actions one by one.' },
    constraints: ['Shown as “Manual” in Claude Code; the value is still “default”.'],
    versions: {
      note: 'The “manual” alias needs 2.1.200. C-Launcher writes “default”, which older versions accept too.',
    },
    sources: [modeSource('available-modes'), CLI],
  },
  {
    ...mode,
    id: 'mode-plan',
    label: 'Plan',
    value: 'plan',
    summary: 'Reads and proposes a plan before changing your files.',
    risk: { level: 'low', why: 'Edits through file tools usually wait for your approval.' },
    constraints: [
      'Not strictly read-only: a shell command run while planning can still change files.',
    ],
    versions: { note: NO_MIN },
    sources: [modeSource('analyze-before-you-edit-with-plan-mode'), CLI],
  },
  {
    ...mode,
    id: 'mode-accept-edits',
    label: 'Accept edits',
    value: 'acceptEdits',
    summary: 'Edits files in your working folder without asking. Most other commands still ask.',
    risk: { level: 'caution', why: 'Files change, move or get deleted before you review them.' },
    constraints: ['Also approves mkdir, touch, mv, cp, sed, rm and rmdir inside the folder.'],
    versions: { note: NO_MIN },
    sources: [modeSource('auto-approve-file-edits-with-acceptedits-mode'), CLI],
  },
  {
    ...mode,
    id: 'mode-auto',
    label: 'Auto',
    value: 'auto',
    summary: 'Runs without routine prompts. A classifier model reviews actions instead of you.',
    risk: {
      level: 'caution',
      why: 'Fewer prompts, and the docs say it does not guarantee safety.',
    },
    constraints: [
      'Needs a supported model, and an organization can turn it off. If unavailable, the session starts in Manual.',
      'Ignored in project and local settings files.',
    ],
    versions: { note: 'Built-in starting mode in a terminal since 2.1.283.' },
    sources: [modeSource('eliminate-prompts-with-auto-mode'), CLI, CHANGELOG],
  },
  {
    ...mode,
    id: 'mode-dont-ask',
    label: 'Don’t ask',
    value: 'dontAsk',
    summary: 'Denies whatever would have asked. Meant for CI and scripts with pre-approved tools.',
    risk: { level: 'low', why: 'Refuses instead of asking, but your allow rules still run.' },
    constraints: ['Without allow rules, Claude can do little more than read.'],
    versions: { note: NO_MIN },
    sources: [modeSource('allow-only-pre-approved-tools-with-dontask-mode'), CLI],
  },
  {
    ...mode,
    id: 'mode-bypass',
    label: 'Bypass permissions',
    value: 'bypassPermissions',
    summary: 'Turns off most permission prompts and safety checks.',
    risk: {
      level: 'high',
      why: 'Mistakes and prompt injection run unchecked. The docs limit it to isolated containers and VMs.',
    },
    constraints: [
      'Refused as root or with sudo on Linux and macOS.',
      'Ignored in project and local settings files since 2.1.257.',
    ],
    versions: { note: NO_MIN },
    sources: [modeSource('skip-all-checks-with-bypasspermissions-mode'), CLI],
  },
] as const satisfies readonly CatalogEntry[];

export const MODEL_CHOICES = [
  {
    ...model,
    id: 'model-opus',
    label: 'Opus',
    value: 'opus',
    summary: 'The docs’ starting point for most coding and multi-step work.',
    risk: { level: 'low', why: 'Changes cost and speed, not permissions.' },
    constraints: ['An alias: the version behind it moves over time and by provider.'],
    versions: { note: 'Opus 5.6, its current target, needs 2.1.354.' },
    sources: [MODELS, CLI],
  },
  {
    ...model,
    id: 'model-sonnet',
    label: 'Sonnet',
    value: 'sonnet',
    summary: 'Lighter, well-scoped tasks.',
    risk: { level: 'low', why: 'Changes cost and speed, not permissions.' },
    constraints: ['An alias: the version behind it moves over time and by provider.'],
    versions: { note: 'Sonnet 5.6, its current target, needs 2.1.354.' },
    sources: [MODELS, CLI],
  },
  {
    ...model,
    id: 'model-haiku',
    label: 'Haiku',
    value: 'haiku',
    summary: 'Fast and efficient, for simple tasks.',
    risk: { level: 'low', why: 'Changes cost and speed, not permissions.' },
    constraints: ['Haiku 5.5 on the Anthropic API, Haiku 4.5 on most other providers.'],
    versions: { note: 'Resolves to Haiku 5.5 since 2.1.293.' },
    sources: [MODELS, CLI],
  },
  {
    ...model,
    id: 'model-fable',
    label: 'Fable',
    value: 'fable',
    summary: 'The hardest and longest-running tasks.',
    risk: { level: 'low', why: 'Changes cost and speed, not permissions.' },
    constraints: ['May bill to usage credits, depending on your plan.'],
    versions: { min: '2.1.170', note: 'Fable 5.2, its current target, needs 2.1.321.' },
    sources: [MODELS, CHANGELOG],
  },
] as const satisfies readonly CatalogEntry[];

export const DENY_RULES = {
  id: 'deny-rules',
  group: 'guardrail',
  label: 'Deny rules',
  summary: 'Refuses the tools, commands and files you list, in every permission mode.',
  flag: '--disallowedTools',
  settingsKey: 'permissions.deny',
  risk: { level: 'low', why: 'Only removes abilities. The risk is trusting it too much.' },
  constraints: [
    'A Bash rule matches the command as Claude writes it: Bash(rm *) does not stop /bin/rm or sh -c.',
    'A Read rule covers file tools and commands such as cat. A script can still open the file.',
    'Adds to your other deny rules. It never removes one.',
  ],
  versions: { note: NO_MIN },
  sources: [
    { title: 'Permission rules', url: `${PERMISSIONS}#permission-rule-syntax` },
    CLI,
    SETTINGS_REFERENCE,
  ],
  verifiedOn: CHECKED_ON,
} as const satisfies CatalogEntry;

const sandbox = { group: 'guardrail', verifiedOn: CHECKED_ON } as const;

export const SANDBOX = {
  ...sandbox,
  id: 'sandbox',
  label: 'Bash sandbox',
  summary: 'Limits where shell commands can write and which sites they can reach.',
  settingsKey: 'sandbox.enabled',
  risk: { level: 'low', why: 'Only adds limits, but the docs say it is not a security boundary.' },
  constraints: [
    'Covers shell commands only: not Claude’s file and web tools, hooks or MCP servers.',
    'Commands can still read most of your files. Some credential folders are hidden since 2.1.341.',
    'macOS, Linux and WSL2. Linux and WSL2 need bubblewrap and socat. Not on native Windows.',
  ],
  versions: { min: '2.0.24', note: 'Added in 2.0.24.' },
  sources: [{ title: 'Set up Bash sandboxing', url: SANDBOX_SETUP }, SANDBOX_REFERENCE, CHANGELOG],
} as const satisfies CatalogEntry;

export const SANDBOX_REQUIRED = {
  ...sandbox,
  id: 'sandbox-required',
  label: 'Sandbox required',
  summary: 'Claude Code refuses to start when the sandbox cannot run.',
  settingsKey: 'sandbox.failIfUnavailable',
  risk: { level: 'low', why: 'Without it, commands run with no sandbox when it cannot start.' },
  constraints: ['Always written with the sandbox.', 'Has no effect in Anthropic-hosted sessions.'],
  versions: { min: '2.1.83', note: 'Added in 2.1.83.' },
  sources: [
    { title: 'Require a working sandbox', url: `${SANDBOX_SETUP}#require-a-working-sandbox` },
    SETTINGS_REFERENCE,
    CHANGELOG,
  ],
} as const satisfies CatalogEntry;

export const SANDBOX_STRICT = {
  ...sandbox,
  id: 'sandbox-strict',
  label: 'No retry outside the sandbox',
  summary: 'Claude cannot ask to run a command again without the sandbox.',
  settingsKey: 'sandbox.allowUnsandboxedCommands',
  risk: { level: 'low', why: 'Only adds a limit. Commands that need more access fail.' },
  constraints: ['Commands you type after “!” still run outside the sandbox.'],
  versions: { min: '2.0.30', note: 'Added in 2.0.30.' },
  sources: [
    {
      title: 'Turn off unsandboxed retries',
      url: `${SANDBOX_SETUP}#turn-off-the-retry-with-strict-sandbox-mode`,
    },
    SETTINGS_REFERENCE,
    CHANGELOG,
  ],
} as const satisfies CatalogEntry;

export const SANDBOX_AUTO_ALLOW = {
  ...sandbox,
  id: 'sandbox-auto-allow',
  label: 'Sandboxed commands without prompts',
  summary: 'Runs most sandboxed shell commands without asking you.',
  settingsKey: 'sandbox.autoAllowBashIfSandboxed',
  risk: {
    level: 'caution',
    why: 'Commands can change or delete files in your working folder without asking.',
  },
  constraints: ['Approves nothing in Auto or Plan mode.', 'Deny rules still apply.'],
  versions: { note: 'On by default before 2.1.324, so C-Launcher always writes it.' },
  sources: [
    { title: 'Choose a sandbox mode', url: `${SANDBOX_SETUP}#sandbox-modes` },
    SETTINGS_REFERENCE,
  ],
} as const satisfies CatalogEntry;

export const SANDBOX_SITES = {
  ...sandbox,
  id: 'sandbox-sites',
  label: 'Allowed sites',
  summary: 'Sites that sandboxed commands can reach without asking.',
  settingsKey: 'sandbox.network.allowedDomains',
  risk: { level: 'caution', why: 'A command can send anything it reads to a site you allow.' },
  constraints: ['example.com does not include its subdomains: add *.example.com.'],
  versions: { note: NO_MIN },
  sources: [
    { title: 'Allow a website or server', url: `${SANDBOX_SETUP}#network-isolation` },
    SETTINGS_REFERENCE,
  ],
} as const satisfies CatalogEntry;

export const SANDBOX_ONLY_SITES = {
  ...sandbox,
  id: 'sandbox-only-sites',
  label: 'Refuse every other site',
  summary: 'Sandboxed commands reach only the sites you allow. Nobody is asked.',
  settingsKey: 'sandbox.network.strictAllowlist',
  risk: { level: 'low', why: 'Only adds a limit. With no site listed, installs and fetches fail.' },
  constraints: [
    'Ignored in project and local settings files.',
    'Sites from your own WebFetch(domain:…) allow rules stay allowed.',
  ],
  versions: { min: '2.1.219', note: 'Added in 2.1.219.' },
  sources: [
    {
      title: 'Block hosts you haven’t allowed',
      url: `${SANDBOX_SETUP}#block-hosts-you-havent-allowed`,
    },
    SETTINGS_REFERENCE,
    CHANGELOG,
  ],
} as const satisfies CatalogEntry;

const FOLDERS: CatalogSource = {
  title: 'Working directories',
  url: `${PERMISSIONS}#working-directories`,
};

export const FOLDER_WRITES = {
  id: 'folder-writes',
  group: 'guardrail',
  label: 'Folder limit: writes',
  summary:
    'Claude’s Write, Edit and NotebookEdit tools refuse paths outside your working folders, in every mode.',
  settingsKey: 'permissions.blockWritesOutsideWorkingDirectories',
  risk: {
    level: 'low',
    why: 'Only adds a limit. The risk is reading it as a wall: shell commands are not held.',
  },
  constraints: [
    'Does not limit shell commands, MCP tools or the programs hooks run.',
    'Claude can no longer enter or leave a git worktree by itself.',
    'Claude Code’s own settings files are refused too, even inside the folder.',
    'A true in any settings file applies. To lift it, remove the key and restart.',
  ],
  versions: { min: '2.1.314', note: 'Added in 2.1.314.' },
  sources: [
    {
      title: 'Block writes outside the working directories',
      url: `${SETTINGS_REFERENCE.url}#permissions-blockwritesoutsideworkingdirectories`,
    },
    FOLDERS,
    CHANGELOG,
  ],
  verifiedOn: CHECKED_ON,
} as const satisfies CatalogEntry;

export const FOLDER_READS = {
  id: 'folder-reads',
  group: 'guardrail',
  label: 'Folder limit: reads',
  summary:
    'Claude’s Read, Grep, Glob and LSP tools refuse paths outside your working folders, in every mode.',
  settingsKey: 'permissions.blockReadsOutsideWorkingDirectories',
  risk: {
    level: 'low',
    why: 'Only adds a limit, and more questions: shell commands that read outside ask you first.',
  },
  constraints: [
    'Shell commands are not refused: one that reads outside, or that Claude Code cannot check, such as inline code, asks you first, even in Bypass.',
    'With the sandbox on, sandboxed commands also lose your home folder and mounted drives, except the working folders.',
    'Files Claude Code needs stay readable, such as skills, plugins and CLAUDE.md under ~/.claude.',
    'The public JSON schema did not list this key on 2026-12-23, so an editor may underline it.',
  ],
  versions: { min: '2.1.257', note: 'Added in 2.1.257.' },
  sources: [
    {
      title: 'Block reads outside the working directories',
      url: `${SETTINGS_REFERENCE.url}#permissions-blockreadsoutsideworkingdirectories`,
    },
    FOLDERS,
    CHANGELOG,
  ],
  verifiedOn: CHECKED_ON,
} as const satisfies CatalogEntry;

export const ADDED_FOLDERS = {
  id: 'added-folders',
  group: 'session',
  label: 'Other folders',
  summary: 'Adds folders Claude can read and edit, next to the one you launch from.',
  flag: '--add-dir',
  settingsKey: 'permissions.additionalDirectories',
  risk: {
    level: 'caution',
    why: 'Claude reads and edits there as in the launch folder, and sandboxed commands can write there.',
  },
  constraints: [
    'Each path must be a folder that exists: one that does not is left out, and Claude Code still starts.',
    'Network shares such as \\\\server\\share cannot be added.',
    'Written in a project’s .claude/settings.json, a folder does not count for the folder limit.',
    'Gives file access only: most .claude configuration in these folders is not loaded.',
  ],
  versions: { min: '1.0.18', note: 'Added in 1.0.18.' },
  sources: [
    FOLDERS,
    {
      title: 'Let one directory through the block',
      url: `${SETTINGS_REFERENCE.url}#let-one-directory-through-the-read-or-write-block`,
    },
    CLI,
    CHANGELOG,
  ],
  verifiedOn: CHECKED_ON,
} as const satisfies CatalogEntry;

export const REMOTE_CONTROL = {
  id: 'remote-control',
  group: 'session',
  label: 'Remote Control',
  summary: 'Follow and steer this session from claude.ai or the Claude app.',
  flag: '--remote-control',
  settingsKey: 'remoteControlAtStartup',
  risk: {
    level: 'caution',
    why: 'Anyone signed in to your Claude account can steer a session on this computer.',
  },
  constraints: [
    'Needs a claude.ai sign-in on a paid plan; API keys are not supported.',
    'Not available through Bedrock, Google Cloud, Foundry or an LLM gateway.',
    'Kept as a flag here: the settings key is about every session, not this one.',
  ],
  versions: { note: 'Listed in claude --help since 2.1.133. The exact minimum is not documented.' },
  sources: [REMOTE, CLI, CHANGELOG],
  verifiedOn: CHECKED_ON,
} as const satisfies CatalogEntry;

export const SETTINGS_FLAG = {
  id: 'settings-flag',
  group: 'delivery',
  label: 'Settings for one session',
  summary: 'Loads a JSON file, or JSON typed inline, for this session only.',
  flag: '--settings',
  risk: { level: 'low', why: 'Overrides your own settings files, never managed ones.' },
  constraints: [
    'The file must be a regular file of 2 MiB or less.',
    'Most lists merge with your other settings instead of replacing them.',
  ],
  versions: { min: '1.0.61', note: 'Added in 1.0.61.' },
  sources: [SETTINGS, CLI, CHANGELOG],
  verifiedOn: CHECKED_ON,
} as const satisfies CatalogEntry;

export const CATALOG: readonly CatalogEntry[] = [
  ...PERMISSION_MODES,
  DENY_RULES,
  SANDBOX,
  SANDBOX_REQUIRED,
  SANDBOX_STRICT,
  SANDBOX_AUTO_ALLOW,
  SANDBOX_SITES,
  SANDBOX_ONLY_SITES,
  FOLDER_WRITES,
  FOLDER_READS,
  ADDED_FOLDERS,
  ...MODEL_CHOICES,
  REMOTE_CONTROL,
  SETTINGS_FLAG,
];

export type PermissionMode = (typeof PERMISSION_MODES)[number]['value'];
export type ModelAlias = (typeof MODEL_CHOICES)[number]['value'];
