# STATUS · C-Launcher

Last updated: 2026-12-22 · Loop 003 · Version 0.3.0

**Online at https://sonixz.github.io/c-launcher/. Loop 001 is accepted; Loops 001a and 003 wait for the owner. No real user has tried it yet.**

## Works

- The public page, identical to `dist/c-launcher.html`, which also works offline from disk.
- Permission mode, deny rules, Bash sandbox, model and Remote Control; flags, settings file or inline JSON; bash, zsh and PowerShell (no sandbox there: it does not run on native Windows).
- Deny rules and the sandbox, tried in real Claude Code sessions on WSL2 with commands from the page.
- A better mode for each of five reasons to skip permissions, and a [guide](docs/guide.md).
- CI checks every push and publishes `main` when all checks pass.

## Not checked

- A real person using it: [usability test](docs/usability-test.md).
- The sandbox on macOS; deny rules with Claude Code on Windows, and in Bypass mode.
- Firefox, Safari, a real phone, a real session with Remote Control on.
- That a failing check really stops a publication: the workflow says so, nobody provoked it.

## Not there

- Allow and ask rules, MCP servers and most Claude Code options. The page says what it covers. See [BACKLOG.md](BACKLOG.md).

Details: [report](loops/003-report.json) · [devlog](devlog/loop-003.html)
