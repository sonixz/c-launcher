/** For each reason to reach for --dangerously-skip-permissions, a launch with guardrails. */

import type { PermissionMode } from './catalog';

export interface Swap {
  readonly reason: string;
  readonly mode: PermissionMode;
  readonly guardrail: string;
}

export const SWAPS: readonly Swap[] = [
  {
    reason: 'It asks me too often.',
    mode: 'auto',
    guardrail:
      'A classifier reviews actions before they run and blocks the ones it judges risky. Fewer prompts, not zero risk.',
  },
  {
    reason: 'Let it edit. I’ll read the diff.',
    mode: 'acceptEdits',
    guardrail:
      'Edits and basic file commands go through in your folder. Most of the rest still asks.',
  },
  {
    reason: 'I don’t know this codebase yet.',
    mode: 'plan',
    guardrail: 'Claude reads and proposes. You approve the plan before it edits.',
  },
  {
    reason: 'It runs in CI. Nobody can answer.',
    mode: 'dontAsk',
    guardrail: 'Whatever you did not approve beforehand is refused, not run.',
  },
  {
    reason: 'I really want no prompts at all.',
    mode: 'bypassPermissions',
    guardrail:
      'Then the guardrail is the box around it: a container or a VM, not your own machine.',
  },
];
