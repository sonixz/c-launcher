/** Deny rules: ready-made ones, and checks on the ones people type. Pure. */

import { argProblem, type Shell } from './shell';

export interface DenyPreset {
  readonly id: string;
  readonly label: string;
  readonly help: string;
  readonly rules: readonly string[];
  /** Claude may use its PowerShell tool on Windows, and Bash rules do not cover it. */
  readonly powershell?: readonly string[];
}

export const DENY_PRESETS = [
  {
    id: 'project-secrets',
    label: 'Read secret files in the project',
    help: '.env files and folders named secrets. To keep .env.example readable, add Read(!.env.example) below.',
    rules: ['Read(.env)', 'Read(.env.*)', 'Read(secrets/**)'],
  },
  {
    id: 'home-credentials',
    label: 'Read credentials in your home folder',
    help: 'SSH, GnuPG, AWS, Google Cloud, Azure, Kubernetes, Docker, npm, Git and GitHub CLI.',
    rules: [
      'Read(~/.ssh/**)',
      'Read(~/.gnupg/**)',
      'Read(~/.aws/**)',
      'Read(~/.config/gcloud/**)',
      'Read(~/.azure/**)',
      'Read(~/.kube/**)',
      'Read(~/.docker/config.json)',
      'Read(~/.npmrc)',
      'Read(~/.git-credentials)',
      'Read(~/.config/gh/**)',
    ],
  },
  {
    id: 'git-push',
    label: 'Push with git',
    help: 'You push yourself, after reading the changes.',
    rules: ['Bash(git push *)'],
    powershell: ['PowerShell(git push *)'],
  },
  {
    id: 'delete',
    label: 'Delete with rm',
    help: 'Other ways to delete remain, such as a script or git clean.',
    rules: ['Bash(rm *)'],
    powershell: ['PowerShell(Remove-Item *)'],
  },
  {
    id: 'web',
    label: 'Fetch from the web',
    help: 'The WebFetch tool, curl and wget. Other programs can still connect.',
    rules: ['WebFetch', 'Bash(curl *)', 'Bash(wget *)'],
    powershell: [
      'PowerShell(curl.exe *)',
      'PowerShell(Invoke-WebRequest *)',
      'PowerShell(Invoke-RestMethod *)',
    ],
  },
] as const satisfies readonly DenyPreset[];

export type DenyPresetId = (typeof DENY_PRESETS)[number]['id'];

/** Non-empty lines, trimmed. */
export function lines(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line !== '');
}

/** The rules to write: ready-made ones first, so a typed `Read(!…)` can carve out of them. */
export function denyRules(presets: readonly DenyPresetId[], typed: string, shell: Shell): string[] {
  const ready = DENY_PRESETS.filter(({ id }) => presets.includes(id)).flatMap(
    (preset: DenyPreset) => [
      ...preset.rules,
      ...(shell === 'powershell' ? (preset.powershell ?? []) : []),
    ],
  );
  return [...new Set([...ready, ...lines(typed)])];
}

const RULE = /^(\*|[A-Za-z][\w*.-]*)(?:\((.*)\))?$/;
const EDIT_INSTEAD = ['Write', 'NotebookEdit', 'MultiEdit'];
const READ_INSTEAD = ['Glob', 'Grep'];
/** Claude Code ignores a rule on a tool's main field written as `Tool(field:value)`. */
const MAIN_FIELD: Record<string, { readonly field: RegExp; readonly example: string }> = {
  Bash: { field: /^command\s*:/, example: 'Bash(rm *)' },
  PowerShell: { field: /^command\s*:/, example: 'PowerShell(Remove-Item *)' },
  Read: { field: /^file_path\s*:/, example: 'Read(./path)' },
  Edit: { field: /^file_path\s*:/, example: 'Edit(./path)' },
  WebFetch: { field: /^url\s*:/, example: 'WebFetch(domain:example.com)' },
};

/** Says why a deny rule would not do what it seems to, and what to write instead. */
export function ruleProblem(rule: string): string | undefined {
  const unsafe = argProblem(rule, 'posix');
  if (unsafe !== undefined) return unsafe;
  const [, tool = '', inside] = RULE.exec(rule) ?? [];
  if (tool === '') return 'Write a tool name, or a tool and what to block: Bash(git push *).';
  if (tool.startsWith('mcp__')) {
    return inside === undefined
      ? undefined
      : `Claude Code skips MCP rules with parentheses in settings. Write ${tool}.`;
  }
  if (/^[a-z]/.test(tool)) {
    return `Tool names start with a capital letter: ${tool.charAt(0).toUpperCase()}${tool.slice(1)}.`;
  }
  if (inside === undefined || inside === '*') return undefined;
  if (inside.trim() === '') return `Say what to block between the parentheses, or write ${tool}.`;
  if (EDIT_INSTEAD.includes(tool)) return `${tool}(…) never matches a path. Write Edit(${inside}).`;
  if (READ_INSTEAD.includes(tool)) return `${tool}(…) never matches a path. Write Read(${inside}).`;
  const main = MAIN_FIELD[tool];
  if (main?.field.test(inside)) return `Claude Code ignores this form. Write ${main.example}.`;
  if (tool === 'WebFetch' && !/^\w+\s*:(?!\/\/)/.test(inside)) {
    return 'Name the site like this: WebFetch(domain:example.com).';
  }
  return tool === 'Read' || tool === 'Edit' ? pathRuleProblem(tool, inside) : undefined;
}

function pathRuleProblem(tool: string, path: string): string | undefined {
  if (/^[A-Za-z]:[/\\]/.test(path)) {
    const posix = `//${path.charAt(0).toLowerCase()}${path.slice(2).replaceAll('\\', '/')}`;
    return `Write the drive this way: ${tool}(${posix}).`;
  }
  if (path.startsWith('~\\') || path.startsWith('.\\')) {
    return `Use forward slashes: ${tool}(${path.replaceAll('\\', '/')}).`;
  }
  if (/^\/[^/]/.test(path)) {
    return `One “/” does not mean the root of the disk. Write ${tool}(/${path}), or ${tool}(.${path}) for the project.`;
  }
  return undefined;
}

/** Where Claude's file tools may go. The launch folder needs no path: Claude Code knows it. */
export const FOLDER_LIMITS = [
  {
    id: 'any',
    label: 'Anywhere',
    help: 'No folder limit. Your mode and your rules decide.',
    scope: 'nothing written',
  },
  {
    id: 'write',
    label: 'Write only here',
    help: 'Claude’s file tools create and edit files in this folder only. They still read anywhere.',
    scope: 'shell commands not included',
  },
  {
    id: 'all',
    label: 'Read and write only here',
    help: 'Claude’s file tools read, create and edit files in this folder only.',
    scope: 'shell commands not included',
  },
] as const;

export type FolderLimit = (typeof FOLDER_LIMITS)[number]['id'];

const WHOLE_DISK = /^([/\\]+|[A-Za-z]:[/\\]*)$/;
const WHOLE_HOME = /^(~[/\\]*|\/(home|Users)\/[^/]+\/*|[A-Za-z]:[/\\]Users[/\\][^/\\]+[/\\]*)$/i;

/** A pasted path without the quotes some file managers put around it. */
export function cleanPath(text: string): string {
  const path = text.trim();
  const quoted = /^(["'])(.*)\1$/.exec(path);
  return quoted ? (quoted[2] ?? '').trim() : path;
}

/** Non-empty lines as paths, without quotes around them. */
export function folderLines(text: string): string[] {
  return lines(text)
    .map(cleanPath)
    .filter((path) => path !== '');
}

/** What is wrong with the way a path is written, whichever folder it names. */
function shapeProblem(path: string): string | undefined {
  if (/^[A-Za-z_]+\(.*\)$/.test(path)) {
    return 'Type the path of a folder here. Rules go in “Your own rules”.';
  }
  if (/[*?]/.test(path)) return 'Type one folder, not a pattern: “*” and “?” are not expanded.';
  if (/^\$|^%\w+%/.test(path)) {
    return 'Variables are not expanded here. Type the path itself, or start with ~/ for your home folder.';
  }
  if (path.startsWith('~\\')) return `Use a forward slash after “~”: ~/${path.slice(2)}.`;
  if (/^~[^/]/.test(path)) return 'Start with ~/ for your own home folder, or type the full path.';
  return undefined;
}

const NETWORK_SHARE = /^(\/\/|\\\\)./;

/** Says why a typed folder cannot be opened next to the launch folder, and what to write. */
export function folderProblem(path: string): string | undefined {
  const problem = argProblem(path, 'posix') ?? shapeProblem(path);
  if (problem !== undefined) return problem;
  if (WHOLE_DISK.test(path)) {
    return 'This opens the whole disk, so the limit would stop nothing. Name a project folder.';
  }
  if (WHOLE_HOME.test(path)) {
    return 'This opens your whole home folder, so the limit would stop little. Name a project folder.';
  }
  if (NETWORK_SHARE.test(path)) {
    return 'Network shares cannot be added. For a folder on this computer, start with one “/” or a drive letter.';
  }
  if (/^\.[/\\]*$/.test(path)) return 'That is the folder you launch from: it is already open.';
  return undefined;
}

/**
 * Says why the command cannot start in a typed folder, and what to write.
 * The path is always on the command line, so the terminal's own refusals apply.
 */
export function launchProblem(path: string, shell: Shell, limited: boolean): string | undefined {
  const problem = argProblem(path, shell) ?? shapeProblem(path);
  if (problem !== undefined) return problem;
  if (/^\.[/\\]*$/.test(path)) {
    return 'Leave this empty: the command already starts where your terminal is.';
  }
  if (NETWORK_SHARE.test(path)) {
    return 'Claude Code refuses most network shares. Type a folder on this computer.';
  }
  if (!/^(\/|~(\/|$)|[A-Za-z]:([/\\]|$))/.test(path)) {
    return 'Type the full path, starting with “/”, “~/” or a drive letter, so the command works from anywhere.';
  }
  if (shell === 'powershell' && path.startsWith('~')) {
    return 'Type the full path: “~” is not reliable here in PowerShell.';
  }
  if (limited && WHOLE_DISK.test(path)) {
    return 'Starting at the root of the disk, the limit would stop nothing. Name a project folder.';
  }
  if (limited && WHOLE_HOME.test(path)) {
    return 'Starting in your whole home folder, the limit would stop little. Name a project folder.';
  }
  return undefined;
}

const HOST =
  /^(\*\.)?([a-z0-9]([a-z0-9-]*[a-z0-9])?)(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)*(:\d{1,5})?$/i;

/** Says why a site cannot go on the sandbox's allowed list. */
export function siteProblem(site: string): string | undefined {
  if (HOST.test(site)) return undefined;
  return 'Write only the site, such as registry.npmjs.org or *.example.com. No https://, no path.';
}
