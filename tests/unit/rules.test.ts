import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { Ajv } from 'ajv';
import { DENY_PRESETS, ruleProblem, siteProblem } from '../../src/rules';
import { DEFAULT_CONFIG, generate, type LaunchConfig } from '../../src/generate';

const run = (changes: Partial<LaunchConfig> = {}) => generate({ ...DEFAULT_CONFIG, ...changes });
const ALL = DENY_PRESETS.map(({ id }) => id);

function argv(command: string): string[] {
  const script = `claude() { printf '%s\\0' "$@"; }\n${command}`;
  const { stdout, status } = spawnSync('bash', ['-c', script], { encoding: 'utf8' });
  assert.equal(status, 0);
  return stdout.split('\0').slice(0, -1);
}

test('ready-made rules pass the same checks as typed ones, in both shells', () => {
  for (const shell of ['posix', 'powershell'] as const) {
    const { problems, output } = run({ denyPresets: ALL, shell });
    assert.deepEqual(problems, []);
    const { permissions } = JSON.parse(output?.json ?? '') as { permissions: { deny: string[] } };
    for (const rule of permissions.deny) assert.equal(ruleProblem(rule), undefined, rule);
    assert.equal(permissions.deny.includes('PowerShell(git push *)'), shell === 'powershell');
  }
});

test('rules reach claude one by one, and never swallow a prompt', () => {
  const { output } = run({ denyPresets: ['git-push'], denyTyped: 'WebFetch\n\n  Read(a b/**) \n' });
  assert.deepEqual(argv(`${output?.command ?? ''} hello`), [
    '--disallowedTools',
    'Bash(git push *)',
    'WebFetch',
    'Read(a b/**)',
    '--permission-mode',
    'default',
    'hello',
  ]);
});

test('typed exceptions come after ready-made rules, and duplicates go away', () => {
  const { output } = run({
    denyPresets: ['project-secrets'],
    denyTyped: 'Read(!.env.example)\nRead(.env)',
  });
  const settings = JSON.parse(output?.json ?? '') as { permissions: { deny: string[] } };
  assert.deepEqual(settings.permissions.deny, [
    'Read(.env)',
    'Read(.env.*)',
    'Read(secrets/**)',
    'Read(!.env.example)',
  ]);
});

test('a rule Claude Code would ignore or misread is refused, with what to write', () => {
  const cases: [string, RegExp][] = [
    ['rm -rf', /Write a tool name/],
    ['Bash(rm *', /Write a tool name/],
    ['Bash()', /write Bash\.$/],
    ['bash(rm *)', /capital letter: Bash/],
    ['Write(docs/**)', /Write Edit\(docs\/\*\*\)/],
    ['NotebookEdit(a.ipynb)', /Write Edit\(a\.ipynb\)/],
    ['Grep(docs/**)', /Write Read\(docs\/\*\*\)/],
    ['Bash(command:rm *)', /ignores this form/],
    ['WebFetch(https://example.com)', /domain:example\.com/],
    ['WebFetch(url:https://example.com)', /ignores this form/],
    ['Read(/etc/passwd)', /Write Read\(\/\/etc\/passwd\)/],
    ['Read(C:\\Users\\me\\a.txt)', /Read\(\/\/c\/Users\/me\/a\.txt\)/],
    ['mcp__github__push(x)', /Write mcp__github__push\.$/],
    ['Read(\u202Etxt)', /invisible/],
    ['--print', /option/],
  ];
  for (const [rule, message] of cases) {
    assert.match(ruleProblem(rule) ?? '', message, rule);
    const { output, problems } = run({ denyTyped: `WebFetch\n${rule}` });
    assert.equal(output, undefined);
    assert.deepEqual(
      problems.map(({ field }) => field),
      ['denyTyped'],
    );
  }
  for (const rule of [
    '*',
    'Bash',
    'Write(*)',
    'mcp__*',
    'mcp__github',
    'Agent(model:opus)',
    'Read(//etc/passwd)',
    'Read(~/.zshrc)',
    'WebFetch(domain:*.example.com)',
    'Edit(./Finance (2024)/**)',
  ]) {
    assert.equal(ruleProblem(rule), undefined, rule);
  }
});

test('the sandbox is strict, required, and written through --settings with flags', () => {
  const { output } = run({ sandbox: true, denyPresets: ['delete'], mode: 'acceptEdits' });
  const [flag, inline = '', ...rest] = argv(output?.command ?? '');
  assert.equal(flag, '--settings');
  assert.deepEqual(rest, ['--permission-mode', 'acceptEdits']);
  const sandbox = {
    enabled: true,
    failIfUnavailable: true,
    allowUnsandboxedCommands: false,
    autoAllowBashIfSandboxed: false,
  };
  assert.deepEqual(JSON.parse(inline), { permissions: { deny: ['Bash(rm *)'] }, sandbox });
  assert.deepEqual((JSON.parse(output?.json ?? '') as { sandbox: object }).sandbox, sandbox);
});

test('sites are checked, and only reach the settings when the sandbox is on', () => {
  for (const site of ['example.com', '*.npmjs.org', 'api.example.com:443', 'localhost'])
    assert.equal(siteProblem(site), undefined, site);
  for (const site of ['https://example.com', 'example.com/path', '*', 'example.*', 'a b', ''])
    assert.ok(siteProblem(site), site);
  const on = run({ sandbox: true, sandboxSites: 'example.com\n', sandboxOnlySites: true });
  assert.match(
    on.output?.command ?? '',
    /"allowedDomains":\["example\.com"\],"strictAllowlist":true/,
  );
  assert.equal(
    run({ sandbox: true, sandboxSites: 'https://x.y' }).problems[0]?.field,
    'sandboxSites',
  );
  const off = run({ sandboxSites: 'https://x.y', sandboxOnlySites: true });
  assert.equal(off.output?.json.includes('sandbox'), false);
});

test('PowerShell gets an explanation instead of a sandbox', () => {
  for (const method of ['flags', 'file'] as const) {
    const { output, problems } = run({ sandbox: true, shell: 'powershell', method });
    assert.equal(output, undefined);
    assert.match(problems[0]?.message ?? '', /WSL2/);
  }
});

test('the notes say what each guardrail leaves open', () => {
  const text = (changes: Partial<LaunchConfig>) =>
    run(changes)
      .notes.map((note) => note.text)
      .join('\n');
  assert.match(text({ denyPresets: ['delete'] }), /\/bin\/rm/);
  assert.match(text({ denyPresets: ['project-secrets'] }), /A script can still open/);
  assert.doesNotMatch(text({ denyPresets: ['project-secrets'], sandbox: true }), /A script can/);
  assert.match(text({ sandbox: true }), /not a security boundary/);
  assert.match(text({ sandbox: true }), /bubblewrap and socat/);
  assert.match(text({ sandbox: true, mode: 'bypassPermissions' }), /any site without asking/);
  assert.match(text({ sandbox: true, sandboxStrict: false }), /outside the sandbox/);
  assert.match(text({ sandbox: true, sandboxAutoAllow: true, mode: 'auto' }), /no effect/);
  assert.match(
    text({ sandbox: true, sandboxOnlySites: true, version: '2.1.200' }),
    /Refuse every other site needs Claude Code 2\.1\.219/,
  );
});

test('guardrail settings are valid against the public schema', () => {
  const validate = new Ajv({ strict: false }).compile(
    JSON.parse(readFileSync('tests/fixtures/claude-code-settings.extract.json', 'utf8')) as object,
  );
  const { output } = run({
    denyPresets: ALL,
    denyTyped: 'mcp__github',
    sandbox: true,
    sandboxSites: '*.npmjs.org',
    sandboxOnlySites: true,
  });
  assert.ok(validate(JSON.parse(output?.json ?? '')), JSON.stringify(validate.errors));
});
