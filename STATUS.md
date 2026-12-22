# STATUS · C-Launcher

Last updated: 2026-12-22 · Loop 001a · Version 0.2.0

**Online at https://sonixz.github.io/c-launcher/. Loop 001 is accepted; Loop 001a waits for the owner. No real user has tried it yet.**

## Works

- The public page, identical to `dist/c-launcher.html`, which also works offline from disk.
- A better mode for each of five reasons to skip permissions, and a [guide](docs/guide.md).
- Permission mode, model and Remote Control; flags, settings file or inline JSON; bash, zsh and PowerShell.
- CI checks every push and publishes `main` when all checks pass.

## Not checked

- A real person using it: [usability test](docs/usability-test.md).
- Firefox, Safari, a real phone.
- A PowerShell command with Claude Code on Windows, and a real session with Remote Control on.
- That a failing check really stops a publication: the workflow says so, nobody provoked it.

## Not there

- Deny rules, sandbox settings and most Claude Code options. The page says what it covers. See [BACKLOG.md](BACKLOG.md).

Details: [report](loops/001a-report.json) · [devlog](devlog/loop-001a.html)
