# BACKLOG · C-Launcher

In order. Loops 002 to 005 follow the roadmap in the Loop 001 mission; the owner starts each one. Loop 006, the design, was not in the roadmap and came first; Loop 006a redid it after the owner's feedback.

## Carried over from earlier loops

- [ ] Run the [usability test](docs/usability-test.md) with a real person.
- [ ] Owner: put the copyright holder's name in [LICENSE](LICENSE).
- [ ] Owner: confirm or change the proposed choices in [DECISIONS.md](DECISIONS.md).
- [ ] Owner, repository settings: turn on private vulnerability reporting, and require CI before merging.
- [ ] Try the page in Firefox and Safari, on a real phone and tablet, and in Windows high-contrast mode.
- [ ] Owner: say whether “monochrome” in [VISION.md](VISION.md) changes. The page uses one accent colour and three risk colours.
- [ ] Owner: confirm or change the interface of Loop 006a, [ADR 0009](docs/adr/0009-interface.md).
- [ ] Try a PowerShell command with Claude Code installed on Windows.
- [ ] Try a session with Remote Control on. So far only the parsing of the flag is checked.

## Loop 002 · CLI catalog and command generation

- [ ] More flags: starting prompt, effort, session name, added folders, resume and continue, worktree.
- [ ] Print mode (`-p`) and which options only work with it.
- [ ] Which options conflict, and a minimum version wherever a source gives one.

## Loop 003 · Deny rules and sandbox

- [x] Deny rules, with the official syntax and its traps.
- [x] Sandbox settings, with their limits stated.
- [ ] Moved out by the owner's go, no loop yet: allow and ask rules; MCP configuration files, without ever asking for a secret.
- [ ] Try the sandbox on macOS.

## Loop 004 · Profiles, import, export and validation

- [ ] Ready-made profiles, and saving your own.
- [ ] Import a settings file, validate it, and explain what it allows.

## Loop 005 · Catalog updates and tests

- [x] Publish on GitHub Pages: done early, in Loop 001a.
- [ ] Notice when the official docs or the schema change, and re-check the dates.

## Loop 006 · Design and responsive layout

- [x] Three steps, risk in colour, the command as the centre, the reasons at the top.
- [x] A layout for every screen from 320 px wide, with a short command bar on phones and tablets.
- [x] Forced colours and reduced motion.
- [x] Why the page exists and who it is for, on the page and in the README.

## Loop 006a · Interface, second pass

- [x] One centred column, three steps, each choice in one place: the reasons are on the mode cards.
- [x] One accent colour for what can be clicked and what is chosen; contrast measured in both themes.
- [x] The command docked at the bottom of the window on every screen, at rest in step 3.
- [x] A theme button for the visit; the lower part as cards and folded sections.
- [ ] Remember the theme: it would need storage, which the page promises not to use. Owner's call.

## Ideas, not planned

- A print style, and a way to send the command from a phone to a computer.

- Sandbox: hide more credentials, add write folders, exclude a command.
- fish and cmd.exe.
- Turning Remote Control off for one session.
