import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { argProblem, quoteArg, quotePath, quotePosix, quotePowerShell } from '../../src/shell';

/** Values chosen to break naive quoting. Each must come back from a shell unchanged. */
const NASTY = [
  'plain',
  'two words',
  "it's",
  "''",
  "'; echo pwned; '",
  '$(echo pwned)',
  '`echo pwned`',
  '$HOME ${HOME}',
  'a && b || c; d | e > f',
  '"double"',
  'back\\slash',
  'ends with \\',
  '*?[a-z]{1,2}',
  '!history !!',
  '=ls',
  '~root',
  '#comment',
  '%PATH%',
  'été 東京 🚀',
  '\u2018curly\u2019 \u201Alow\u201B',
  '{"model":"opus","permissions":{"defaultMode":"default"}}',
  'claude-opus-4-6[1m]',
  '',
];

const has = (program: string, args: string[]): boolean =>
  spawnSync(program, args, { stdio: 'ignore' }).status === 0;

for (const shell of ['bash', 'zsh', 'dash']) {
  test(
    `${shell} gives back every value unchanged`,
    {
      skip: !has(shell, ['-c', 'true']) && `${shell} is not installed`,
    },
    () => {
      const script = `printf '%s\\0' ${NASTY.map(quotePosix).join(' ')}`;
      const { stdout, status } = spawnSync(shell, ['-c', script], { encoding: 'utf8' });
      assert.equal(status, 0);
      assert.deepEqual(stdout.split('\0').slice(0, -1), NASTY);
    },
  );
}

/** Set C_LAUNCHER_POWERSHELL to test another PowerShell, such as powershell.exe from WSL. */
const powershell = process.env.C_LAUNCHER_POWERSHELL ?? 'pwsh';
const powershellMissing =
  !has(powershell, ['-NoProfile', '-Command', 'exit 0']) && `${powershell} is not installed`;

function runPowerShell(script: string): string {
  const encoded = Buffer.from(
    `$ProgressPreference='SilentlyContinue'\n${script}`,
    'utf16le',
  ).toString('base64');
  const { stdout, stderr, status } = spawnSync(
    powershell,
    ['-NoProfile', '-NonInteractive', '-EncodedCommand', encoded],
    { encoding: 'utf8' },
  );
  assert.equal(status, 0, stderr);
  return stdout;
}

test('PowerShell parses every value unchanged', { skip: powershellMissing }, () => {
  const script = `function show { foreach ($a in $args) { [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes([string]$a)) + '.' } }
show ${NASTY.map(quotePowerShell).join(' ')}`;
  const seen = runPowerShell(script)
    .split('.')
    .slice(0, -1)
    .map((line) => Buffer.from(line.trim(), 'base64').toString('utf8'));
  assert.deepEqual(seen, NASTY);
});

test(
  'PowerShell hands accepted values to a program unchanged',
  {
    skip:
      powershellMissing || (powershell !== 'pwsh' && 'needs a Node that this PowerShell can run'),
  },
  () => {
    const accepted = NASTY.filter(
      (value) => value !== '' && argProblem(value, 'powershell') === undefined,
    );
    assert.ok(accepted.length >= 10);
    const node = quotePowerShell(process.execPath);
    const script = `& ${node} -e 'console.log(JSON.stringify(process.argv.slice(1)))' -- ${accepted.map(quotePowerShell).join(' ')}`;
    assert.deepEqual(JSON.parse(runPowerShell(script)), accepted);
  },
);

test('simple values stay readable, without quotes', () => {
  assert.equal(quoteArg('claude-opus-5-6', 'posix'), 'claude-opus-5-6');
  assert.equal(quoteArg('claude-opus-5-6', 'powershell'), 'claude-opus-5-6');
  assert.equal(quoteArg("it's", 'posix'), `'it'\\''s'`);
  assert.equal(quoteArg("it's", 'powershell'), `'it''s'`);
});

test('a leading ~/ still means home in POSIX shells', () => {
  assert.equal(quotePath('~/my files/a.json', 'posix'), "~/'my files/a.json'");
  const { stdout } = spawnSync('bash', ['-c', `printf %s ${quotePath('~/a b', 'posix')}`], {
    encoding: 'utf8',
    env: { ...process.env, HOME: '/home/someone' },
  });
  assert.equal(stdout, '/home/someone/a b');
});

test('values that cannot be passed safely are refused', () => {
  for (const shell of ['posix', 'powershell'] as const) {
    assert.ok(argProblem('--dangerously-skip-permissions', shell));
    assert.ok(argProblem('two\nlines', shell));
    assert.ok(argProblem('flipped \u202E text', shell));
    assert.equal(argProblem('Fix the login bug', shell), undefined);
  }
  for (const value of ['a&b', 'a|b', 'a"b', '%PATH%', 'a>b', 'dir\\']) {
    assert.ok(argProblem(value, 'powershell'), value);
    assert.equal(argProblem(value, 'posix'), undefined, value);
  }
});
