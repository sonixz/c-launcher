import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { DEFAULT_CONFIG, generate } from '../../src/generate';
import { SWAPS } from '../../src/swaps';

test('the guide and the page suggest the same commands', () => {
  const guide = readFileSync('docs/guide.md', 'utf8');
  for (const { mode } of SWAPS) {
    const { output } = generate({ ...DEFAULT_CONFIG, mode, bypassAccepted: true });
    assert.ok(output && guide.includes(output.command), mode);
  }
});

test('Bypass comes last, and only with a container or a VM', () => {
  const last = SWAPS.at(-1);
  assert.equal(last?.mode, 'bypassPermissions');
  assert.match(last.guardrail, /container or a VM/);
});
