# STATUS · C-Launcher

Last updated: 2026-12-22 · Loop 001 · Version 0.1.0

**Built and checked. Not accepted by the owner yet, not deployed, not tried by a real user.**

## Works

- `dist/c-launcher.html` opens from disk, offline, and builds a command and its JSON.
- Permission mode, model and Remote Control; flags, settings file or inline JSON; bash, zsh and PowerShell.
- Checks pass locally and in [GitHub Actions](https://github.com/sonixz/c-launcher/actions/runs/51107723731).
- Seven generated commands were run with Claude Code 2.1.355, which reported the expected mode and model.

## Not checked

- A real person using it: [usability test](docs/usability-test.md).
- Firefox, Safari, a real phone.
- A PowerShell command with Claude Code on Windows, and a real session with Remote Control on.

## Not there

- Most Claude Code options. The page lists what it covers. See [BACKLOG.md](BACKLOG.md).
- GitHub Pages: planned, not set up.

Details: [report](loops/001-report.json) · [devlog](devlog/loop-001.html)
