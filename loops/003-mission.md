# Loop 003 — Deny rules and the Bash sandbox · C-Launcher

> Mission rendered by loop0 · 2026-12-22 · save as `loops/003-mission.md` before building
> Project: `c-launcher` · Loop: `loop-003` · Repository: existing — inspect before changing · Size: medium

## Objective
Let a person add two stronger guardrails to their launch command without learning the syntax: deny rules, and Claude Code's Bash sandbox. Say plainly what each one stops and what it does not.

## Request (user’s words)
> go pour la loop 003, les règles deny pis le sandbox

## The promise — mandatory
The product's promise makes these mandatory. They are in scope even if the loop is small.

- Every option written has an official source and a check date
- Never say or imply that a rule or the sandbox isolates Claude Code
- A rule or setting that Claude Code would ignore is refused with an explanation, not copied
- No request, no storage, works offline

## Decisions
### Confirmed by the user — requirements
- **Order:** Loop 003 before Loop 002 — The owner started it.
- **Scope:** Deny rules and sandbox only; allow and ask rules and MCP wait — The owner named these two.

### Proposed — recommendations, not confirmed; you may revisit them with a stated reason
- **Defaults:** Nothing preselected; once the sandbox is on, strict choices are preselected
- **Sandbox that cannot start:** Always write failIfUnavailable: true — Otherwise Claude Code runs commands unsandboxed.

## Carried over — not finished
These items were not completed according to the previous report. They are not done.

- Usability test with a real person
- Copyright holder's name in LICENSE
- Proposed decisions to confirm
- Firefox, Safari, a real phone, Claude Code on Windows, a real Remote Control session
- A failing check stopping the publication, and the share preview: not checked

## Scope
- Ready-made deny rules, one click each: secret files in the project, credentials in the home folder, git push, deleting, web access
- Your own deny rules, one per line, checked against the documented syntax and its known traps
- Sandbox: on or off, refuse to start when it cannot run, no retry outside it, fewer prompts as an option, allowed sites, refuse all other sites
- Correct output for flags, settings file and inline JSON, in bash, zsh and PowerShell
- Notes that change with the choices: what a rule does not match, what the sandbox does not cover, what must be installed
- Catalog entries, guide, page limits section and project documents
- Publish through the existing CI

## Out of scope
- Allow and ask rules
- MCP servers
- Masking credentials, extra write folders and commands excluded from the sandbox
- Other CLI flags (Loop 002), profiles and import (Loop 004)
- Repository settings

## Loop contract
Follow the loop described in `LOOP.md` at the repository root: **Mission** → **Discover** → **Plan** → **Build** → **Validate** → **Document** → **Report**. If `LOOP.md` is missing, say so in your report and follow these steps anyway.

## Acceptance criteria
- [ ] Experience: One click adds a ready-made deny rule; the command updates at once
- [ ] Experience: The person never has to write JSON or know the rule syntax
- [ ] Experience: On a phone, the command stays in view while choosing
- [ ] Experience: Each refused rule says what to write instead
- [ ] Each ready-made rule and sandbox key matches the official docs, with source and date
- [ ] Claude Code accepts the generated commands, and a real session shows a denied action being refused
- [ ] The sandbox is tried for real where the computer allows it; otherwise it is reported as not run
- [ ] PowerShell with the sandbox gives an explanation instead of a command
- [ ] Rules documented as having no effect are refused with the right alternative
- [ ] Unit, browser and accessibility tests pass from disk, locally served, and on the public address
- [ ] Real use: every form and main flow done in a real browser, as a user would (not only through tests that call the code directly), with screenshots or transcripts in the devlog; what is handed to the user to use (a link, a command, a password) is tried exactly as it is written to them; if that cannot run here, the check is `not_run`, carried over and named in the summary.
- [ ] This mission is saved as `loops/003-mission.md` and the report as `loops/003-report.json`.
- [ ] The project documents listed in `LOOP.md` and their diagrams are updated wherever this loop changed what they describe.
- [ ] If the devlog standard is on: `devlog/loop-003.html` tells this loop and is linked from `devlog/index.html`.

## Risks and unknowns
- False sense of safety: a Bash rule matches the text Claude writes, not the program
- Shell quoting of parentheses, stars and JSON
- The docs move fast; minimum versions differ per key

## Honest reporting
The honest reporting rules in `LOOP.md` apply: a test is `passed` only if you ran it and saw it pass; anything not executed is `not_run`. Only the user accepts a loop.

## Report
Write `loops/003-report.json` (format in `LOOP.md`), starting from these values, then give the user a short summary. Do not add a status or acceptance field.

```json
{
  "schemaVersion": "loop0.report/1",
  "projectId": "c-launcher",
  "loopId": "loop-003"
}
```
