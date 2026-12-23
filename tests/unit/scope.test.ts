import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { DEFAULT_CONFIG, generate, type LaunchConfig } from '../../src/generate';
import { cleanPath, launchProblem } from '../../src/rules';
import { buildScope } from '../../src/scope';

const run = (changes: Partial<LaunchConfig> = {}) => generate({ ...DEFAULT_CONFIG, ...changes });

function output(changes: Partial<LaunchConfig> = {}) {
  const result = run(changes);
  assert.deepEqual(result.problems, [], JSON.stringify(changes));
  assert.ok(result.output);
  return result.output;
}

/** Runs the command in a real shell where `claude` only says where it was started. */
function started(command: string, shell = 'bash'): { status: number | null; where: string } {
  const script = `claude() { printf '%s' "$PWD"; }\n${command}`;
  const { stdout, status } = spawnSync(shell, ['-c', script], {
    encoding: 'utf8',
    env: { ...process.env, HOME: '/usr' },
    cwd: '/',
  });
  return { status, where: stdout };
}

const scope = (changes: Partial<LaunchConfig> = {}) =>
  buildScope({ ...DEFAULT_CONFIG, ...changes });
const row = (changes: Partial<LaunchConfig>, kind: string) =>
  scope(changes).rows.filter((entry) => entry.kind === kind);

test('with no launch folder, nothing is added to the command', () => {
  const { command, prefix, segments } = output({ launchFolder: '   ' });
  assert.equal(command, 'claude --permission-mode default');
  assert.equal(prefix, undefined);
  assert.equal(segments.join(' '), command);
});

test('a launch folder comes first, and the command still ends with its options', () => {
  const { command, prefix, segments, json } = output({
    launchFolder: '~/projects/my app',
    folders: 'write',
    extraFolders: '../docs',
  });
  assert.equal(prefix, "cd ~/'projects/my app' &&");
  assert.equal(command, `${prefix} ${segments.join(' ')}`);
  assert.equal(segments[0], 'claude');
  assert.match(command, / --add-dir \.\.\/docs --permission-mode default$/);
  // Where the command runs is not a setting of Claude Code.
  assert.doesNotMatch(json, /projects/);
  for (const method of ['file', 'inline'] as const) {
    assert.match(output({ launchFolder: '/srv/app', method }).command, /^cd \/srv\/app && claude /);
  }
});

test('in a real shell, Claude starts in the launch folder, or not at all', () => {
  assert.deepEqual(started(output({ launchFolder: '/usr/bin' }).command), {
    status: 0,
    where: '/usr/bin',
  });
  assert.equal(started(output({ launchFolder: '~/bin' }).command).where, '/usr/bin');
  const missing = started(output({ launchFolder: '/no such folder/here' }).command);
  assert.notEqual(missing.status, 0);
  assert.equal(missing.where, '');
  // A hostile name stays one folder name: nothing in it runs.
  const hostile = started(output({ launchFolder: "/tmp/a'; claude; echo '" }).command);
  assert.equal(hostile.where, '');
});

/** Set C_LAUNCHER_POWERSHELL to test another PowerShell, such as powershell.exe from WSL. */
const powershell = process.env.C_LAUNCHER_POWERSHELL ?? 'pwsh';
const powershellMissing =
  spawnSync(powershell, ['-NoProfile', '-Command', 'exit 0'], { stdio: 'ignore' }).status !== 0 &&
  `${powershell} is not installed`;

test('in PowerShell too, a missing folder stops the line', { skip: powershellMissing }, () => {
  const line = (launchFolder: string) =>
    output({ launchFolder, shell: 'powershell' }).command.replace(/claude .*$/, 'claude');
  assert.equal(
    line('C:\\no such folder'),
    "Set-Location -LiteralPath 'C:\\no such folder' -ErrorAction Stop; claude",
  );
  const say = (script: string): string => {
    const encoded = Buffer.from(
      `$ProgressPreference='SilentlyContinue'\nfunction claude { 'STARTED' }\n${script}`,
      'utf16le',
    ).toString('base64');
    return spawnSync(powershell, ['-NoProfile', '-NonInteractive', '-EncodedCommand', encoded], {
      encoding: 'utf8',
    }).stdout;
  };
  assert.doesNotMatch(say(line('C:\\no such folder')), /STARTED/);
  // A folder that exists on both Windows and the others: where PowerShell itself lives.
  assert.match(say('Set-Location -LiteralPath $PSHOME -ErrorAction Stop; claude'), /STARTED/);
});

test('a launch folder the command could not use is refused, with what to write', () => {
  const refused: [string, RegExp, Partial<LaunchConfig>?][] = [
    ['projects/app', /Type the full path/],
    ['../app', /Type the full path/],
    ['.', /Leave this empty/],
    ['~bob/app', /Start with ~\//],
    ['/srv/*', /not a pattern/],
    ['$HOME/app', /Variables are not expanded/],
    ['//server/share/app', /network shares/],
    ['--print', /Start with something other than “-”/],
    ['~/app', /not reliable here in PowerShell/, { shell: 'powershell' }],
    ['C:\\a&b', /PowerShell can misread/, { shell: 'powershell' }],
    ['/', /root of the disk/, { folders: 'write' }],
    ['~', /whole home folder/, { folders: 'all' }],
    ['/home/someone', /whole home folder/, { folders: 'write' }],
  ];
  for (const [launchFolder, why, changes] of refused) {
    const result = run({ launchFolder, ...changes });
    assert.equal(result.output, undefined, launchFolder);
    assert.deepEqual(
      result.problems.map((problem) => problem.field),
      ['launchFolder'],
      launchFolder,
    );
    assert.match(result.problems[0]?.message ?? '', why, launchFolder);
  }
  // Without a limit, the home folder and the root are the visitor's business.
  for (const path of ['~', '/', '/home/someone', 'C:\\Users\\someone']) {
    assert.equal(launchProblem(path, 'posix', false), undefined, path);
  }
  assert.equal(launchProblem('C:\\work\\my app', 'powershell', true), undefined);
});

test('quotes around a pasted path are removed, in both folder fields', () => {
  assert.equal(cleanPath(' "C:\\Users\\me\\My App" '), 'C:\\Users\\me\\My App');
  assert.equal(cleanPath("'/srv/my app'"), '/srv/my app');
  assert.equal(cleanPath('"unbalanced'), '"unbalanced');
  assert.equal(cleanPath('say "hi"'), 'say "hi"');
  const plain = output({ launchFolder: '/srv/my app', folders: 'write', extraFolders: '/srv/b c' });
  const quoted = output({
    launchFolder: '"/srv/my app"',
    folders: 'write',
    extraFolders: '\'/srv/b c\'\n"/srv/b c"',
  });
  assert.deepEqual(quoted, plain);
});

test('the note says the command moves first and stops if the folder is missing', () => {
  const text = (changes: Partial<LaunchConfig>) =>
    run(changes)
      .notes.map((note) => note.text)
      .join('\n');
  assert.match(text({ launchFolder: '/srv/app' }), /goes to your launch folder first, and stops/);
  assert.doesNotMatch(text({}), /launch folder/);
});

test('the scope: with no limit, everything is open and nothing is refused', () => {
  const { rows, shell, typedFileRules } = scope();
  assert.deepEqual(
    rows.map(({ kind, read, write }) => [kind, read, write]),
    [
      ['launch', 'open', 'open'],
      ['rest', 'open', 'open'],
    ],
  );
  const [first] = rows;
  assert.equal(first?.label, 'The folder you run the command in');
  assert.equal(first.typed, false);
  assert.match(shell, /still read and write wherever your account can/);
  assert.equal(typedFileRules, 0);
});

test('the scope follows the folder limit', () => {
  assert.deepEqual(
    row({ folders: 'write' }, 'rest').map(({ read, write }) => [read, write]),
    [['open', 'refused']],
  );
  assert.deepEqual(
    row({ folders: 'all' }, 'rest').map(({ read, write }) => [read, write]),
    [['refused', 'refused']],
  );
  const changes = { folders: 'write', extraFolders: '"../docs"\n~/notes\n../docs' } as const;
  assert.deepEqual(
    row(changes, 'added').map(({ label, read, write }) => [label, read, write]),
    [
      ['../docs', 'open', 'open'],
      ['~/notes', 'open', 'open'],
    ],
  );
  // Other folders are only written with a limit, so only drawn with one.
  assert.deepEqual(row({ folders: 'any', extraFolders: '../docs' }, 'added'), []);
});

test('the scope names the launch folder only when the command uses it', () => {
  const [typed] = row({ launchFolder: '"~/projects/app"' }, 'launch');
  assert.equal(typed?.label, '~/projects/app');
  assert.equal(typed.typed, true);
  const [unusable] = row({ launchFolder: 'projects/app' }, 'launch');
  assert.equal(unusable?.label, 'The folder you run the command in');
});

test('the scope draws the two ready-made file rules, closed for reading and writing', () => {
  const rules = row({ denyPresets: ['project-secrets', 'home-credentials', 'delete'] }, 'rule');
  assert.deepEqual(
    rules.map(({ label, depth, read, write }) => [label, depth, read, write]),
    [
      ['.env, .env.* and secrets/', 1, 'refused', 'refused'],
      ['~/.ssh, ~/.aws and 8 more', 0, 'refused', 'refused'],
    ],
  );
  // The secrets sit inside the launch folder: right after it, before any other folder.
  const kinds = scope({
    denyPresets: ['project-secrets', 'home-credentials'],
    folders: 'write',
    extraFolders: '../docs',
  }).rows.map(({ kind }) => kind);
  assert.deepEqual(kinds, ['launch', 'rule', 'added', 'rule', 'rest']);
  assert.equal(scope({ denyTyped: 'Read(notes/**)\nBash(rm *)\nEdit(db/**)' }).typedFileRules, 2);
});

test('the sentence about shell commands never says they are held when they are not', () => {
  for (const folders of ['any', 'write', 'all'] as const) {
    assert.match(scope({ folders }).shell, /^A shell command can still read and write wherever/);
    assert.match(scope({ folders, sandbox: true }).shell, /^Sandboxed shell commands write only/);
  }
  assert.match(scope({ folders: 'all' }).shell, /asks you first/);
  assert.match(scope({ folders: 'write', sandbox: true }).shell, /still read most of the disk/);
  assert.match(scope({ folders: 'all', sandbox: true }).shell, /cannot read your home folder/);
});
