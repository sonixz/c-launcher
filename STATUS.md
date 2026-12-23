# STATUS · C-Launcher

Last updated: 2026-12-23 · Loop 007a · Version 0.7.0

**Online at https://sonixz.github.io/c-launcher/, with a folder limit, a launch folder that the command goes to first, and a small tree that shows what Claude's file tools can reach. The owner said they love the interface of Loop 006a. Loop 001 is accepted; Loops 001a, 003, 006, 006a, 007 and 007a wait for the owner's word. No outside user has tried it yet.**

## Works

- The public page, identical to `dist/c-launcher.html`, which also works offline from disk.
- Permission mode, deny rules, a folder limit, Bash sandbox, model and Remote Control; flags, settings file or inline JSON; bash, zsh and PowerShell. On PowerShell there is no sandbox, which does not run on native Windows, and a folder limit needs the settings file.
- The folder limit, tried with Claude Code 2.1.357 and commands copied from the page: a write outside the folder is refused in Manual and in Bypass, a read too when reads are limited, and an added folder stays writable from `--add-dir` and from the JSON.
- What the limit leaves open, also tried: with the write limit on, a one-line Python script still wrote outside the folder. The cards, the notes and the Limits section say so.
- A launch folder: pasted from another folder, the command started Claude Code 2.1.357 in the launch folder, and nothing started when the folder was missing, in bash and in Windows PowerShell 5.1 with a stand-in for `claude`.
- A tree of the scope, drawn from the choices: open or refused, for reading and writing, for each folder named. The page reads no disk.
- With no launch folder, the same commands and JSON as version 0.6.0: 300 series of choices compared on both pages.
- One centred column with three steps. Each mode is a card with the reason it answers, and the command stays at the bottom of the window until step 3.
- A layout from 320 to 2560 px wide, in light, dark and forced colours, checked in Chromium by a browser test and by eye. A header button switches light and dark for the visit.
- Every catalog entry checked again on 2026-12-23 against the docs and Claude Code 2.1.357: flags, settings keys, links and version numbers.
- The page and the README say why C-Launcher exists and who it is for, and a [guide](docs/guide.md) explains each mode and each layer.
- CI checks every push and publishes `main` when all checks pass. A failing check does stop a publication: seen on 2026-12-22.

## Not checked

- A real person outside the project using it: [usability test](docs/usability-test.md). The owner has used versions 0.4.1 and 0.5.0.
- The folder limit together with the sandbox: the sandbox cannot run on the build computer, so what the limit does to sandboxed commands comes from the docs.
- The folder limit and the launch folder with Claude Code on native Windows, and Windows paths in a real session: they are quoted and tested, not run. The PowerShell line was tried with a stand-in for `claude`, as one line of a script, not typed at a prompt.
- Firefox, Safari and a real phone or tablet: the sizes were simulated in Chromium. Real high-contrast mode on Windows: emulated only.
- The sandbox on macOS; deny rules with Claude Code on Windows, and in Bypass mode; a real session with Remote Control on.

## Not there

- Allow and ask rules, sandbox folders of your own, MCP servers and most Claude Code options. The page says what it covers. See [BACKLOG.md](BACKLOG.md).

## Waiting for the owner

- An explicit word on Loops 001a, 003, 006, 006a, 007 and 007a.
- How the folder limit, the launch folder and the tree are built: [ADR 0010](docs/adr/0010-folder-limit.md) and [ADR 0011](docs/adr/0011-launch-folder-and-scope.md) are proposed, not confirmed.
- [VISION.md](VISION.md) still says “monochrome”; the page uses one accent colour and three risk colours. See [DECISIONS.md](DECISIONS.md).
- The copyright holder's name in [LICENSE](LICENSE), which people will open once the project is shared.

Details: [report](loops/007a-report.json) · [devlog](devlog/loop-007a.html)
