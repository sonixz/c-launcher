# ADR 0004 · Remote Control stays a flag

- **Date:** 2026-12-22 · **Loop:** loop-001
- **Status:** proposed

## Context

Remote Control can be a flag, `--remote-control [name]`, or a setting, `remoteControlAtStartup`. The setting concerns every session, holds no name, and is ignored when `true` in project files. The docs do not say what it does through `--settings`.

## Decision

The page writes the flag, in all three methods, and says it is not in the JSON. The flag comes first in the command, because its name is optional: a prompt typed at the end would otherwise be taken as the name.

## Alternatives

- **Write the setting in the JSON:** someone saving it as user settings would turn Remote Control on everywhere.

## Consequences

The JSON does not hold every choice, and the page says so. Turning Remote Control off for one session is not covered.
