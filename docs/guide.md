# Launch Claude Code with guardrails

You start Claude Code with this, because the prompts got in the way:

```bash
claude --dangerously-skip-permissions
```

It works, and it is a big trade for one annoyance. This guide gives you a better launch for each reason to use it. Or [pick one on the page](https://sonixz.github.io/c-launcher/) and copy it.

Checked on 2026-12-22 against the [official docs](#sources) and Claude Code 2.1.355.

## What the flag turns off

It is the same as `--permission-mode bypassPermissions`. Most permission prompts and safety checks go away, and tool calls run at once. A mistake, or a hostile instruction hidden in a file Claude reads, runs unchecked. A few things still stop, such as your own deny rules and removals like `rm -rf /`.

Anthropic's docs say to use it only in isolated environments: containers, VMs, or dev containers without internet access.

## Pick by reason

| Why you skip permissions            | Launch with                                  | The guardrail you keep                                                               |
| ----------------------------------- | -------------------------------------------- | ------------------------------------------------------------------------------------ |
| “It asks me too often.”             | `claude --permission-mode auto`              | A classifier reviews actions before they run and blocks the ones it judges risky     |
| “Let it edit. I'll read the diff.”  | `claude --permission-mode acceptEdits`       | Edits and basic file commands go through in your folder; most of the rest still asks |
| “I don't know this codebase yet.”   | `claude --permission-mode plan`              | You approve the plan before it edits                                                 |
| “It runs in CI. Nobody can answer.” | `claude --permission-mode dontAsk`           | Whatever you did not approve beforehand is refused                                   |
| “I really want no prompts.”         | `claude --permission-mode bypassPermissions` | None from Claude Code: run it in a container or a VM                                 |

Not sure? `claude --permission-mode default` is Manual mode: it asks before most edits, commands and network access.

**Write the mode, even the safe one.** Since 2.1.283, a bare `claude` in a terminal starts in auto mode unless your settings say otherwise.

## What to know about each

- **Auto** cuts the prompts but, in the docs' words, “does not guarantee safety”. It needs a supported model, and an organization can turn it off; the session then starts in Manual.
- **Accept edits** also approves `rm`, `mv` and `sed` on files inside your folder. Commit before you start.
- **Plan** is not strictly read-only: a shell command run while planning can still change files.
- **Don't ask** needs allow rules to be useful. In CI, add them with `--allowedTools`, for example `claude -p "run the test suite" --permission-mode dontAsk --allowedTools "Bash(npm test)" "Read"`.
- **Bypass** is refused as root or with sudo on Linux and macOS.

## Add a second layer

A mode decides **when Claude asks**. These limit **what it can do**. [The page](https://sonixz.github.io/c-launcher/) writes the first three for you.

### Deny rules

They refuse a tool, a command or a file in every mode, even Bypass.

```bash
claude --disallowedTools 'Read(.env)' 'Bash(git push *)' --permission-mode acceptEdits
```

Keep another option after the rules, as here. `--disallowedTools` takes several values, so a prompt typed right after them would be read as one more rule.

| You want to block                        | Write                                      | Not                                        |
| ---------------------------------------- | ------------------------------------------ | ------------------------------------------ |
| Edits in a folder                        | `Edit(docs/**)`                            | `Write(docs/**)`, which never matches      |
| Searches in a folder                     | `Read(docs/**)`                            | `Grep(docs/**)`, which never matches       |
| A file anywhere on the disk              | `Read(//etc/passwd)`                       | `Read(/etc/passwd)`, which is not the root |
| A site                                   | `WebFetch(domain:example.com)`             | `WebFetch(https://example.com)`            |
| All `.env.*` files except `.env.example` | `Read(.env.*)`, then `Read(!.env.example)` | The exception first                        |

**Where they stop.** `Bash(rm *)` refuses `rm x`, not `/bin/rm x` or `sh -c 'rm x'`. `Read(.env)` covers Claude's file tools and commands such as `cat`, but a script can still open the file. The sandbox closes that second gap.

### A folder limit

It keeps Claude's file tools in your working folders, in every mode, even Bypass. The working folders are the one you start Claude in, plus the ones you add. Two settings do it, and they have no flag:

```json
{
  "permissions": {
    "blockReadsOutsideWorkingDirectories": true,
    "blockWritesOutsideWorkingDirectories": true
  }
}
```

- `blockWritesOutsideWorkingDirectories` alone: Claude reads anywhere, and creates or edits files only in your folders. Needs Claude Code 2.1.314.
- With `blockReadsOutsideWorkingDirectories` too: nothing outside your folders. Needs 2.1.257.
- To keep one more folder open, add it when you start: `claude --add-dir ../shared-docs`, or list it under `permissions.additionalDirectories`.
- To make the command say where it starts, go there first: `cd ~/projects/my-app && claude …`. In PowerShell before version 7, which has no `&&`: `Set-Location -LiteralPath 'C:\work\my-app' -ErrorAction Stop; claude …`. Both stop when the folder is missing.

| You want                                  | Write                                   | Not                                                                    |
| ----------------------------------------- | --------------------------------------- | ---------------------------------------------------------------------- |
| Everything refused outside the project    | The two settings above                  | A deny rule for everything plus an allow rule: the deny rule wins      |
| One more folder open, with the limit on   | `--add-dir`, or `additionalDirectories` | An allow rule such as `Edit(//srv/data/**)`: no rule passes the limit  |
| That folder in a file the whole team uses | `--add-dir`, or your own user settings  | `additionalDirectories` in the project's `.claude/settings.json` alone |

**Where it stops.** Claude's file tools only. A shell command, an MCP tool or a hook can still write elsewhere: tried on 2026-12-23 with Claude Code 2.1.357, a one-line Python script wrote outside the folder with the write limit on. With reads limited too, a shell command that reads outside, or that Claude Code cannot check, asks you first, even in Bypass. The sandbox, next, is what limits shell commands. Claude also loses the tools that enter a git worktree.

### The Bash sandbox

It limits where shell commands write, and which sites they reach. It has no flag of its own, so it goes through settings:

```json
{
  "permissions": { "defaultMode": "acceptEdits", "deny": ["Read(.env)"] },
  "sandbox": {
    "enabled": true,
    "failIfUnavailable": true,
    "allowUnsandboxedCommands": false,
    "autoAllowBashIfSandboxed": false,
    "network": { "allowedDomains": ["registry.npmjs.org"], "strictAllowlist": true }
  }
}
```

- `failIfUnavailable`: without it, commands run **with no sandbox** when it cannot start.
- `allowUnsandboxedCommands: false`: Claude cannot run a blocked command again outside the sandbox.
- `strictAllowlist`: every other site is refused. Claude Code ignores this one in a project's settings.
- With the sandbox on, `Read` deny rules written in settings also apply to scripts.

macOS needs nothing more. On Debian, Ubuntu and WSL2: `sudo apt-get install bubblewrap socat`. It does not run on native Windows.

**Where it stops.** Shell commands only: not Claude's file and web tools, hooks or MCP servers. Commands can still read most of your files. Anthropic's docs say it is not a security boundary.

### A container or a VM

It puts all of Claude Code in a box. It is the strongest of the four, but not magic: a session with network access can still leak what Claude can read.

For a team, managed settings can also forbid Bypass, with `permissions.disableBypassPermissionsMode` set to `"disable"`.

## Make it a habit

**One command per situation**, in `~/.bashrc` or `~/.zshrc`:

```bash
alias claude-plan='claude --permission-mode plan'
alias claude-auto='claude --permission-mode auto'
```

**One default everywhere**, in `~/.claude/settings.json`. Merge it with what is already there:

```json
{
  "permissions": {
    "defaultMode": "default"
  }
}
```

A project's `.claude/settings.json` can set a mode for everyone who works on it, except `auto` and `bypassPermissions`, which Claude Code ignores there.

## Sources

Opened on 2026-12-22, and on 2026-12-23 for the folder limit. Claude Code changes often: if a page and this guide disagree, trust the page.

- [Permission modes](https://code.claude.com/docs/en/permission-modes)
- [Permissions and rules](https://code.claude.com/docs/en/permissions)
- [Settings and precedence](https://code.claude.com/docs/en/settings)
- [Bash sandboxing](https://code.claude.com/docs/en/sandboxing), its [setup](https://code.claude.com/docs/en/sandbox-setup) and its [reference](https://code.claude.com/docs/en/sandbox-reference)
- [Settings reference](https://code.claude.com/docs/en/settings-reference), with [the folder limit](https://code.claude.com/docs/en/settings-reference#permissions-blockwritesoutsideworkingdirectories) and [working directories](https://code.claude.com/docs/en/permissions#working-directories)
- [Isolated environments](https://code.claude.com/docs/en/sandbox-environments)
- [CLI reference](https://code.claude.com/docs/en/cli-reference)
