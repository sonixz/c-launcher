# STATUS · C-Launcher

Last updated: 2026-12-22 · Loop 006 · Version 0.4.1

**Online at https://sonixz.github.io/c-launcher/, with a new look that holds on every screen. Loop 001 is accepted; Loops 001a, 003 and 006 wait for the owner. No real user has tried it yet.**

## Works

- The public page, identical to `dist/c-launcher.html`, which also works offline from disk.
- Permission mode, deny rules, Bash sandbox, model and Remote Control; flags, settings file or inline JSON; bash, zsh and PowerShell (no sandbox there: it does not run on native Windows).
- The same commands and JSON as version 0.3.0: 300 series of choices compared on both pages.
- A layout from 320 to 2560 px wide, in light, dark and forced colours, checked in Chromium by a browser test and by eye.
- One click on a reason to skip permissions picks a better mode, and a [guide](docs/guide.md) explains each.
- The page and the README say why C-Launcher exists and who it is for.
- CI checks every push and publishes `main` when all checks pass.

## Not checked

- A real person using it: [usability test](docs/usability-test.md).
- Firefox, Safari and a real phone or tablet: the sizes were simulated in Chromium. Real high-contrast mode on Windows: emulated only.
- The sandbox on macOS; deny rules with Claude Code on Windows, and in Bypass mode; a real session with Remote Control on.
- That a failing check really stops a publication: the workflow says so, nobody provoked it.

## Not there

- Allow and ask rules, MCP servers and most Claude Code options. The page says what it covers. See [BACKLOG.md](BACKLOG.md).

## Waiting for the owner

- [VISION.md](VISION.md) still says “monochrome”; the look approved in Loop 006 uses colour for risk. See [DECISIONS.md](DECISIONS.md).

Details: [report](loops/006-report.json) · [devlog](devlog/loop-006.html)
