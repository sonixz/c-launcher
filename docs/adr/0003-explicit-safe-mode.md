# ADR 0003 · The permission mode is always written

- **Date:** 2026-12-22 · **Loop:** loop-001
- **Status:** proposed

## Context

The [official docs](https://code.claude.com/docs/en/permission-modes) say that since Claude Code 2.1.283, a terminal session with no configured mode starts in `auto`. A short command such as `claude --model opus` would therefore not ask before most actions.

## Decision

- Every command or JSON states the mode. The preselected one is Manual.
- Manual is written `default`, not `manual`: the alias needs 2.1.200, and the docs say both work.
- Bypass permissions gives no output until the user confirms an isolated container or VM. Changing mode clears the confirmation.

## Alternatives

- **Leave the flag out when the choice is the default:** shorter, but wrong since 2.1.283.
- **Leave Bypass out:** people would get it elsewhere, without the warning.

## Consequences

Commands are a little longer and mean the same thing on every version. `claude --help` lists `manual` and not `default`, which may surprise; the catalog explains it.
