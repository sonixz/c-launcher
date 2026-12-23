# STATUS · C-Launcher

Last updated: 2026-12-22 · Loop 006a · Version 0.5.0

**Online at https://sonixz.github.io/c-launcher/, with a second, centred interface built after the owner rejected the first one. Loop 001 is accepted; Loops 001a, 003, 006 and 006a wait for the owner. No real user has tried it yet.**

## Works

- The public page, identical to `dist/c-launcher.html`, which also works offline from disk.
- Permission mode, deny rules, Bash sandbox, model and Remote Control; flags, settings file or inline JSON; bash, zsh and PowerShell (no sandbox there: it does not run on native Windows).
- The same commands and JSON as version 0.4.1: 300 series of choices compared on both pages.
- One centred column with three steps. Each mode is a card with the reason it answers, and the command stays at the bottom of the window until step 3.
- A layout from 320 to 2560 px wide, in light, dark and forced colours, checked in Chromium by a browser test and by eye. A header button switches light and dark for the visit.
- Contrast measured in both themes: text at 5.1 to 1 or more, the edges of controls and of the chosen state at 3.1 to 1 or more.
- The page and the README say why C-Launcher exists and who it is for, and a [guide](docs/guide.md) explains each mode.
- CI checks every push and publishes `main` when all checks pass.

## Not checked

- A real person using it: [usability test](docs/usability-test.md). The owner's own reaction to version 0.4.1 is the only use by a person so far.
- Firefox, Safari and a real phone or tablet: the sizes were simulated in Chromium. Real high-contrast mode on Windows: emulated only.
- The sandbox on macOS; deny rules with Claude Code on Windows, and in Bypass mode; a real session with Remote Control on.
- That a failing check really stops a publication: the workflow says so, nobody provoked it.

## Not there

- Allow and ask rules, MCP servers and most Claude Code options. The page says what it covers. See [BACKLOG.md](BACKLOG.md).

## Waiting for the owner

- Whether this interface is the right one: [ADR 0009](docs/adr/0009-interface.md) is proposed, not confirmed.
- [VISION.md](VISION.md) still says “monochrome”; the page uses one accent colour and three risk colours. See [DECISIONS.md](DECISIONS.md).

Details: [report](loops/006a-report.json) · [devlog](devlog/loop-006a.html)
