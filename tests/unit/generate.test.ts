import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { PERMISSION_MODES } from '../../src/catalog';
import {
  DEFAULT_CONFIG,
  generate,
  isOlder,
  parseVersion,
  type LaunchConfig,
  type LaunchOutput,
} from '../../src/generate';

const run = (changes: Partial<LaunchConfig> = {}) => generate({ ...DEFAULT_CONFIG, ...changes });

function output(changes: Partial<LaunchConfig> = {}): LaunchOutput {
  const result = run(changes);
  assert.deepEqual(result.problems, []);
  assert.ok(result.output);
  return result.output;
}

/** What a real shell would hand to `claude`. */
function argv(command: string): string[] {
  const script = `claude() { printf '%s\\0' "$@"; }\n${command}`;
  const { stdout, status } = spawnSync('bash', ['-c', script], { encoding: 'utf8' });
  assert.equal(status, 0);
  return stdout.split('\0').slice(0, -1);
}

const settingsOf = (json: string) =>
  JSON.parse(json) as { $schema?: string; model?: string; permissions: { defaultMode: string } };

test('the default is Manual, written out, with nothing risky', () => {
  const { command, json } = output();
  assert.equal(command, 'claude --permission-mode default');
  assert.deepEqual(settingsOf(json), {
    $schema: 'https://json.schemastore.org/claude-code-settings.json',
    permissions: { defaultMode: 'default' },
  });
  assert.equal(
    run().notes.some((note) => note.level !== 'info'),
    false,
  );
});

test('the command and the JSON say the same thing for every mode', () => {
  for (const { value: mode } of PERMISSION_MODES) {
    const { command, json } = output({ mode, model: 'opus', bypassAccepted: true });
    const settings = settingsOf(json);
    assert.deepEqual(argv(command), [
      '--model',
      settings.model,
      '--permission-mode',
      settings.permissions.defaultMode,
    ]);
    assert.equal(settings.permissions.defaultMode, mode);
  }
});

test('inline JSON survives the shell and matches the JSON shown', () => {
  const { command, json } = output({ method: 'inline', model: 'sonnet', mode: 'plan' });
  const [flag, inline = ''] = argv(command);
  assert.equal(flag, '--settings');
  const { $schema, ...shown } = settingsOf(json);
  assert.ok($schema);
  assert.deepEqual(JSON.parse(inline), shown);
});

test('the settings file method points at the file and repeats no setting', () => {
  const { command } = output({ method: 'file', model: 'opus', filePath: './my settings.json' });
  assert.deepEqual(argv(command), ['--settings', './my settings.json']);
});

test('Remote Control is a flag, comes first and never enters the JSON', () => {
  for (const method of ['flags', 'file', 'inline'] as const) {
    const { command, json } = output({ remote: true, remoteName: "Zoé's $HOME; rm -rf /", method });
    assert.deepEqual(argv(command).slice(0, 2), ['--remote-control', "Zoé's $HOME; rm -rf /"]);
    assert.equal(json.includes('emote'), false);
  }
  assert.match(output({ remote: true }).command, /^claude --remote-control --permission-mode /);
});

test('Bypass gives nothing to copy until it is confirmed', () => {
  const refused = run({ mode: 'bypassPermissions' });
  assert.equal(refused.output, undefined);
  assert.equal(refused.problems[0]?.field, 'bypassAccepted');
  const confirmed = run({ mode: 'bypassPermissions', bypassAccepted: true });
  assert.ok(confirmed.output);
  assert.ok(confirmed.notes.some((note) => note.level === 'high'));
});

test('bad input gives a problem on its own field and no output', () => {
  const cases: [Partial<LaunchConfig>, string][] = [
    [{ model: 'custom', customModel: '' }, 'customModel'],
    [{ model: 'custom', customModel: 'opus; ls' }, 'customModel'],
    [{ model: 'custom', customModel: '--print' }, 'customModel'],
    [{ remote: true, remoteName: '--print' }, 'remoteName'],
    [{ method: 'file', filePath: ' ' }, 'filePath'],
    [{ method: 'file', filePath: '{"model":"opus"}' }, 'filePath'],
    [{ method: 'file', filePath: 'folder/' }, 'filePath'],
    [{ method: 'file', filePath: '~/a.json', shell: 'powershell' }, 'filePath'],
    [{ method: 'inline', shell: 'powershell' }, 'method'],
  ];
  for (const [changes, field] of cases) {
    const result = run(changes);
    assert.equal(result.output, undefined, JSON.stringify(changes));
    assert.deepEqual(
      result.problems.map((problem) => problem.field),
      [field],
    );
  }
});

test('hidden fields do not block: a bad name is ignored when Remote Control is off', () => {
  assert.ok(output({ remote: false, remoteName: '--print', customModel: '???' }));
});

test('full model names and long-context suffixes are accepted and quoted', () => {
  const { command } = output({ model: 'custom', customModel: 'claude-opus-4-6[1m]' });
  assert.equal(command, "claude --model 'claude-opus-4-6[1m]' --permission-mode default");
});

test('versions are read and compared as numbers', () => {
  assert.deepEqual(parseVersion('2.1.355 (Claude Code)'), [2, 1, 355]);
  assert.equal(parseVersion('latest'), undefined);
  assert.equal(parseVersion('2.1'), undefined);
  assert.equal(isOlder([2, 1, 99], [2, 1, 170]), true);
  assert.equal(isOlder([2, 1, 170], [2, 1, 170]), false);
  assert.equal(isOlder([3, 0, 0], [2, 9, 9]), false);
});

test('an old version is told what it lacks, without blocking the command', () => {
  const text = (changes: Partial<LaunchConfig>) =>
    run(changes)
      .notes.map((note) => note.text)
      .join('\n');
  assert.match(text({ model: 'fable', version: '2.1.99' }), /Fable needs Claude Code 2\.1\.170/);
  assert.doesNotMatch(text({ model: 'fable', version: '2.1.355' }), /needs Claude Code/);
  assert.match(text({ version: '9.0.0' }), /newer than the one checked/);
  assert.match(text({ version: 'abc' }), /not recognized/);
  assert.ok(output({ model: 'fable', version: '2.1.99' }));
});

test('every mode comes with something to know before running it', () => {
  for (const { value: mode } of PERMISSION_MODES) assert.ok(run({ mode }).notes.length > 0, mode);
  assert.match(run({ mode: 'plan' }).notes[0]?.text ?? '', /Not strictly read-only/);
});

test('the command is cut at each option, and the pieces give it back', () => {
  const cases: Partial<LaunchConfig>[] = [
    {},
    { remote: true, remoteName: 'my --session', model: 'opus', denyPresets: ['git-push', 'web'] },
    { sandbox: true, denyTyped: 'Bash(git push --force *)', model: 'sonnet' },
    { method: 'file', remote: true },
    { method: 'inline', denyTyped: 'Bash(npm publish --tag *)' },
    { shell: 'powershell', denyPresets: ['delete'], remote: true, remoteName: "it's" },
  ];
  for (const changes of cases) {
    const { command, segments } = output(changes);
    assert.equal(segments.join(' '), command);
    assert.equal(segments[0], 'claude');
    for (const segment of segments.slice(1)) assert.match(segment, /^--[A-Za-z-]+( |$)/);
  }
  // A value that looks like an option stays inside its own piece.
  assert.deepEqual(output({ denyTyped: 'Bash(git push --force *)' }).segments, [
    'claude',
    "--disallowedTools 'Bash(git push --force *)'",
    '--permission-mode default',
  ]);
});
