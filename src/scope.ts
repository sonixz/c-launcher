/** What Claude's file tools can reach, from the choices made. Pure: it never looks at a disk. */

import { cleanPath, DENY_PRESETS, launchProblem, lines } from './rules';
import { otherFolders, type LaunchConfig } from './generate';

/** What the folder limit and the ready-made rules do. Not a risk level, and not a promise. */
export type Access = 'open' | 'refused';

export interface ScopeRow {
  readonly kind: 'launch' | 'added' | 'rule' | 'rest';
  readonly label: string;
  /** Whether the label is a path the visitor typed, to show it as one. */
  readonly typed: boolean;
  readonly detail: string;
  readonly read: Access;
  readonly write: Access;
  /** 1 for what sits inside the row above it. */
  readonly depth: 0 | 1;
}

export interface Scope {
  readonly rows: readonly ScopeRow[];
  /** What shell commands can do, which this picture does not show. */
  readonly shell: string;
  /** Typed rules on files: they apply, and are not drawn. */
  readonly typedFileRules: number;
}

const HERE = 'The folder you run the command in';
const CLOSED = { read: 'refused', write: 'refused' } as const;
const OPEN = { read: 'open', write: 'open' } as const;

function shellSentence(config: LaunchConfig): string {
  if (config.sandbox) {
    const writes =
      'Sandboxed shell commands write only in the launch folder, the other folders and a few temp folders.';
    return config.folders === 'all'
      ? `${writes} They cannot read your home folder or mounted drives outside those.`
      : `${writes} They can still read most of the disk.`;
  }
  const anywhere = 'A shell command can still read and write wherever your account can.';
  return config.folders === 'all'
    ? `${anywhere} One that reads outside these folders asks you first.`
    : anywhere;
}

export function buildScope(config: LaunchConfig): Scope {
  const typed = cleanPath(config.launchFolder);
  // A folder the command cannot use is not drawn: the tree shows what the command does.
  const usable = launchProblem(typed, config.shell, config.folders !== 'any') === undefined;
  const launch = usable ? typed : '';
  const credentials = DENY_PRESETS.find(({ id }) => id === 'home-credentials')?.rules.length ?? 0;
  const rows: ScopeRow[] = [
    {
      kind: 'launch',
      label: launch === '' ? HERE : launch,
      typed: launch !== '',
      detail: 'Claude starts here',
      depth: 0,
      ...OPEN,
    },
  ];
  if (config.denyPresets.includes('project-secrets')) {
    rows.push({
      kind: 'rule',
      label: '.env, .env.* and secrets/',
      typed: false,
      detail: 'closed by a deny rule, at any depth',
      depth: 1,
      ...CLOSED,
    });
  }
  for (const folder of otherFolders(config)) {
    rows.push({
      kind: 'added',
      label: folder,
      typed: true,
      detail: 'other folder',
      depth: 0,
      ...OPEN,
    });
  }
  if (config.denyPresets.includes('home-credentials')) {
    rows.push({
      kind: 'rule',
      label: `~/.ssh, ~/.aws and ${String(credentials - 2)} more`,
      typed: false,
      detail: 'credentials, closed by deny rules',
      depth: 0,
      ...CLOSED,
    });
  }
  rows.push({
    kind: 'rest',
    label: 'Everywhere else on this computer',
    typed: false,
    detail: config.folders === 'any' ? 'no folder limit' : 'outside the folder limit',
    depth: 0,
    read: config.folders === 'all' ? 'refused' : 'open',
    write: config.folders === 'any' ? 'open' : 'refused',
  });
  return {
    rows,
    shell: shellSentence(config),
    typedFileRules: lines(config.denyTyped).filter((rule) => /^(Read|Edit)\(/.test(rule)).length,
  };
}
