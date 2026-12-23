import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { Ajv } from 'ajv';
import { PERMISSION_MODES } from '../../src/catalog';
import { DEFAULT_CONFIG, generate, type LaunchConfig, type Method } from '../../src/generate';
import { FOLDER_LIMITS, folderProblem } from '../../src/rules';

const run = (changes: Partial<LaunchConfig> = {}) => generate({ ...DEFAULT_CONFIG, ...changes });

function output(changes: Partial<LaunchConfig> = {}) {
  const result = run(changes);
  assert.deepEqual(result.problems, [], JSON.stringify(changes));
  assert.ok(result.output);
  return result.output;
}

const has = (program: string): boolean =>
  spawnSync(program, ['-c', 'true'], { stdio: 'ignore' }).status === 0;

/** What a real shell would hand to `claude`, with a home folder that is not the tester's. */
function argv(command: string, shell = 'bash'): string[] {
  const script = `claude() { printf '%s\\0' "$@"; }\n${command}`;
  const { stdout, status } = spawnSync(shell, ['-c', script], {
    encoding: 'utf8',
    env: { ...process.env, HOME: '/home/someone' },
  });
  assert.equal(status, 0);
  return stdout.split('\0').slice(0, -1);
}

interface Permissions {
  defaultMode: string;
  deny?: string[];
  additionalDirectories?: string[];
  blockReadsOutsideWorkingDirectories?: boolean;
  blockWritesOutsideWorkingDirectories?: boolean;
}
const permissionsOf = (json: string) =>
  (JSON.parse(json) as { permissions: Permissions }).permissions;

const WRITES = { blockWritesOutsideWorkingDirectories: true };
const BOTH = { blockReadsOutsideWorkingDirectories: true, ...WRITES };
const text = (changes: Partial<LaunchConfig>) =>
  run(changes)
    .notes.map((note) => `${note.level}: ${note.text}`)
    .join('\n');

test('no limit is the default and writes nothing, even with folders typed', () => {
  assert.equal(DEFAULT_CONFIG.folders, 'any');
  assert.equal(FOLDER_LIMITS[0].id, 'any');
  for (const method of ['flags', 'file', 'inline'] as const) {
    const plain = output({ method });
    const typed = output({ method, extraFolders: '../docs\n~' });
    assert.deepEqual(typed, plain);
    assert.doesNotMatch(typed.command + typed.json, /block|add-dir|additionalDirectories/);
  }
  assert.equal(output().command, 'claude --permission-mode default');
});

test('each limit writes its documented keys in the JSON', () => {
  assert.deepEqual(permissionsOf(output({ folders: 'write' }).json), {
    defaultMode: 'default',
    ...WRITES,
  });
  assert.deepEqual(permissionsOf(output({ folders: 'all' }).json), {
    defaultMode: 'default',
    ...BOTH,
  });
});

test('with flags, the keys travel as JSON after --settings and nothing else does', () => {
  for (const [folders, keys] of [
    ['write', WRITES],
    ['all', BOTH],
  ] as const) {
    for (const { value: mode } of PERMISSION_MODES) {
      const { command } = output({ folders, mode, bypassAccepted: true, model: 'opus' });
      const [flag, inline = '', ...rest] = argv(command);
      assert.equal(flag, '--settings');
      assert.deepEqual(JSON.parse(inline), { permissions: keys });
      assert.deepEqual(rest, ['--model', 'opus', '--permission-mode', mode]);
    }
  }
});

test('other folders are --add-dir with flags, before the mode, and a list in the JSON', () => {
  const extraFolders = '../shared docs\n~/notes\n/srv/data\n../shared docs';
  const { command, json } = output({ folders: 'write', extraFolders, denyPresets: ['delete'] });
  assert.deepEqual(argv(command).slice(2), [
    '--add-dir',
    '../shared docs',
    '/home/someone/notes',
    '/srv/data',
    '--disallowedTools',
    'Bash(rm *)',
    '--permission-mode',
    'default',
  ]);
  // As typed in the JSON: Claude Code expands "~/" itself, and repeats are dropped.
  assert.deepEqual(permissionsOf(json).additionalDirectories, [
    '../shared docs',
    '~/notes',
    '/srv/data',
  ]);
});

test('a file or inline JSON carries the limit and the folders, with no flag for them', () => {
  const changes = { folders: 'all', extraFolders: '../docs' } as const;
  assert.deepEqual(argv(output({ ...changes, method: 'file' }).command), [
    '--settings',
    './c-launcher.settings.json',
  ]);
  const { command, json } = output({ ...changes, method: 'inline' });
  const [flag, inline = '', ...rest] = argv(command);
  assert.equal(flag, '--settings');
  assert.deepEqual(rest, []);
  const { $schema, ...shown } = JSON.parse(json) as { $schema?: string };
  assert.ok($schema);
  assert.deepEqual(JSON.parse(inline), shown);
  assert.deepEqual(permissionsOf(inline), {
    defaultMode: 'default',
    additionalDirectories: ['../docs'],
    ...BOTH,
  });
});

test('with the sandbox, one --settings carries the rules, the limit and the sandbox', () => {
  const { command } = output({ folders: 'write', sandbox: true, denyPresets: ['git-push'] });
  const [flag, inline = '', ...rest] = argv(command);
  assert.equal(flag, '--settings');
  const settings = JSON.parse(inline) as {
    permissions: Permissions;
    sandbox: { enabled: boolean };
  };
  assert.deepEqual(settings.permissions, { deny: ['Bash(git push *)'], ...WRITES });
  assert.equal(settings.sandbox.enabled, true);
  assert.deepEqual(rest, ['--permission-mode', 'default']);
});

const HARD_PATHS = ['two words', "it's here", 'cost $HOME/x', 'a&b;c|d', 'été 東京', '[id]'];

for (const shell of ['bash', 'zsh']) {
  test(
    `${shell} hands every folder to claude unchanged`,
    { skip: !has(shell) && `${shell} is not installed` },
    () => {
      const { command } = output({ folders: 'write', extraFolders: HARD_PATHS.join('\n') });
      assert.deepEqual(argv(command, shell).slice(2, 3 + HARD_PATHS.length), [
        '--add-dir',
        ...HARD_PATHS,
      ]);
    },
  );
}

test('every folder comes back from the JSON as typed, Windows paths included', () => {
  const paths = [...HARD_PATHS, 'C:\\Users\\me\\My Project', 'D:/work/app', 'say "hi"'];
  const { json } = output({
    folders: 'all',
    extraFolders: paths.join('\r\n'),
    method: 'file',
    shell: 'powershell',
    filePath: '.\\c-launcher.settings.json',
  });
  assert.deepEqual(permissionsOf(json).additionalDirectories, paths);
});

test('a folder that would not do what it seems to is refused, with what to write', () => {
  const refused: [string, RegExp][] = [
    ['/', /whole disk/],
    ['C:\\', /whole disk/],
    ['c:/', /whole disk/],
    ['D:', /whole disk/],
    ['~', /whole home folder/],
    ['~/', /whole home folder/],
    ['/home/someone', /whole home folder/],
    ['/Users/someone/', /whole home folder/],
    ['C:\\Users\\someone', /whole home folder/],
    ['../*', /not a pattern/],
    ['src/**', /not a pattern/],
    ['file?.txt', /not a pattern/],
    ['//server/share', /Network shares/],
    ['\\\\server\\share', /Network shares/],
    ['//c/Users/me/app', /Network shares/],
    ['$HOME/projects', /Variables are not expanded/],
    ['%USERPROFILE%\\app', /Variables are not expanded/],
    ['~bob/app', /Start with ~\//],
    ['~\\app', /forward slash after “~”: ~\/app\./],
    ['.', /already open/],
    ['./', /already open/],
    ['Read(src/**)', /Rules go in/],
    ['--print', /Start with something other than “-”/],
    ['two\tparts', /invisible characters/],
    ['flipped \u202E text', /invisible characters/],
  ];
  for (const [path, why] of refused) {
    assert.match(folderProblem(path) ?? '', why, path);
    const result = run({ folders: 'write', extraFolders: `../fine\n${path}` });
    assert.equal(result.output, undefined, path);
    assert.deepEqual(
      result.problems.map((problem) => problem.field),
      ['extraFolders'],
      path,
    );
    assert.ok(result.problems[0]?.message.startsWith(`“${path}”: `), path);
  }
  const accepted = [
    '..',
    '../docs',
    './packages/app',
    'packages/app',
    '~/projects/app',
    '/srv/data',
    '/home/someone/projects',
    '/mnt/c/work',
    'C:\\work\\app',
    'C:\\Users\\someone\\app',
    'D:/work',
    'my folder',
    'app/[id]',
  ];
  for (const path of accepted) assert.equal(folderProblem(path), undefined, path);
});

test('PowerShell needs the settings file for a limit: the keys have no flag', () => {
  for (const folders of ['write', 'all'] as const) {
    const refused = run({ folders, shell: 'powershell' });
    assert.equal(refused.output, undefined);
    assert.deepEqual(
      refused.problems.map((problem) => problem.field),
      ['method'],
    );
    assert.match(refused.problems[0]?.message ?? '', /Choose “Settings file”/);
    const file = output({
      folders,
      shell: 'powershell',
      method: 'file',
      filePath: '.\\claude.json',
    });
    assert.equal(file.command, 'claude --settings .\\claude.json');
  }
  // Without a limit PowerShell keeps its flags.
  assert.ok(output({ shell: 'powershell', denyPresets: ['delete'] }));
});

test('the notes say what the limit leaves open, with and without the sandbox', () => {
  assert.doesNotMatch(text({}), /folder limit/i);
  const write = text({ folders: 'write' });
  assert.match(write, /caution: The folder limit holds Claude’s file tools only\./);
  assert.match(write, /Shell commands, MCP tools and hooks can still write elsewhere\./);
  assert.match(write, /Turn on the sandbox/);
  assert.doesNotMatch(write, /With reads limited/);
  const all = text({ folders: 'all' });
  assert.match(all, /can still read and write elsewhere/);
  assert.match(all, /With reads limited, a shell command .* asks you first\./);
  assert.match(
    text({ folders: 'all', mode: 'bypassPermissions', bypassAccepted: true }),
    /asks you first, even in Bypass\./,
  );
  assert.match(text({ folders: 'all', mode: 'dontAsk' }), /is refused: Don’t ask never asks\./);
  assert.match(text({ folders: 'all', mode: 'auto' }), /goes to Auto’s classifier or asks you/);
  assert.match(
    text({ folders: 'write', shell: 'powershell', method: 'file' }),
    /does not run on native Windows/,
  );
  const sandboxed = text({ folders: 'write', sandbox: true });
  assert.match(sandboxed, /info: Folder limit and sandbox: .* MCP tools and hooks are not limited/);
  assert.doesNotMatch(sandboxed, /Turn on the sandbox/);
  assert.match(
    text({ folders: 'all', sandbox: true }),
    /sandboxed commands also lose your home folder and mounted drives/,
  );
  assert.doesNotMatch(text({ folders: 'write' }), /Other folders:/);
  assert.match(
    text({ folders: 'write', extraFolders: '../docs' }),
    /Other folders: a path that is not an existing folder is left out/,
  );
});

test('an old version is told which part of the limit it lacks', () => {
  assert.match(
    text({ folders: 'write', version: '2.1.313' }),
    /Folder limit: writes needs Claude Code 2\.1\.314 or later/,
  );
  assert.doesNotMatch(text({ folders: 'write', version: '2.1.314' }), /needs Claude Code/);
  const old = text({ folders: 'all', version: '2.1.256' });
  assert.match(old, /Folder limit: reads needs Claude Code 2\.1\.257 or later/);
  assert.match(old, /Folder limit: writes needs Claude Code 2\.1\.314 or later/);
  assert.doesNotMatch(text({ folders: 'all', version: '2.1.357' }), /needs Claude Code/);
});

test('the limit is cut into its own pieces of the command', () => {
  const { command, segments } = output({ folders: 'all', extraFolders: '../a b\n../c' });
  assert.equal(segments.join(' '), command);
  assert.deepEqual(segments, [
    'claude',
    `--settings '{"permissions":{"blockReadsOutsideWorkingDirectories":true,"blockWritesOutsideWorkingDirectories":true}}'`,
    "--add-dir '../a b' ../c",
    '--permission-mode default',
  ]);
});

test('the JSON is valid against the public schema, but for one key it does not list yet', () => {
  const validate = new Ajv({ strict: false }).compile(
    JSON.parse(readFileSync('tests/fixtures/claude-code-settings.extract.json', 'utf8')) as object,
  );
  const methods: readonly Method[] = ['flags', 'file', 'inline'];
  for (const method of methods) {
    const { json } = output({ folders: 'write', extraFolders: '../docs\n~/notes', method });
    assert.ok(validate(JSON.parse(json)), JSON.stringify(validate.errors));
  }
  // Read on 2026-12-23: the settings reference documents the key, the public schema does not
  // list it. When this fails, the schema has caught up: add the key to the extract.
  const settings = JSON.parse(output({ folders: 'all' }).json) as { permissions: Permissions };
  assert.equal(validate(settings), false);
  assert.deepEqual(
    validate.errors?.map((error) => error.params),
    [{ additionalProperty: 'blockReadsOutsideWorkingDirectories' }],
  );
  delete settings.permissions.blockReadsOutsideWorkingDirectories;
  assert.ok(validate(settings), JSON.stringify(validate.errors));
});
