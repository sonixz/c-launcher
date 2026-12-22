# ADR 0007 · Deny rules and a strict sandbox

- **Date:** 2026-12-22 · **Loop:** loop-003
- **Status:** adding both is confirmed by the owner; how it is done is proposed

## Context

A mode only decides when Claude asks. Deny rules and the Bash sandbox limit what it can do, but both can fail quietly: some rules never match, and by default a sandbox that cannot start lets commands run without it.

## Decision

- Nothing is preselected. The first command stays short.
- A rule the docs describe as ignored or misread gives no command, only what to write instead.
- Once on, the sandbox is required (`failIfUnavailable`) and strict (`allowUnsandboxedCommands: false`). Refusing every other site stays a choice, because it breaks installs.
- With the sandbox on, deny rules go in the same `--settings` value, not in a flag: the docs say it takes blocked paths from settings files.
- PowerShell gets an explanation instead of a sandbox: it does not run on native Windows.

## Alternatives

- **Preselect some rules:** safer at first sight, but people would copy guardrails they did not choose or read.
- **Follow Claude Code's defaults for the sandbox:** fewer failures at launch, but a guardrail that may be missing without a clear stop.
- **Accept any rule and let Claude Code warn:** someone who misses the warning believes the file is protected.

## Consequences

On Linux without bubblewrap and socat, Claude Code refuses to start: the page says so before the copy. Commands with the sandbox are long; a settings file keeps them short. A misspelled tool name, such as `Bsh`, is not caught here: Claude Code warns about it at startup.
