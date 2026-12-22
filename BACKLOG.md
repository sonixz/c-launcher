# BACKLOG · C-Launcher

In order. Loops 002 to 005 follow the roadmap in the Loop 001 mission; the owner starts each one.

## Carried over from earlier loops

- [ ] Run the [usability test](docs/usability-test.md) with a real person.
- [ ] Owner: put the copyright holder's name in [LICENSE](LICENSE).
- [ ] Owner: confirm or change the proposed choices in [DECISIONS.md](DECISIONS.md).
- [ ] Owner, repository settings: turn on private vulnerability reporting, and require CI before merging.
- [ ] Try the page in Firefox and Safari, and on a real phone.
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

## Ideas, not planned

- Sandbox: hide more credentials, add write folders, exclude a command.
- fish and cmd.exe.
- Turning Remote Control off for one session.
