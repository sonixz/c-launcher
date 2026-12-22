# ADR 0005 · POSIX shells and PowerShell, with refusals

- **Date:** 2026-12-22 · **Loop:** loop-001
- **Status:** proposed

## Context

A session name or a path is free text that ends up in a command. POSIX shells have a reliable quoting rule. PowerShell parses single quotes reliably too, but older versions can then pass double quotes wrongly to a program, and `.cmd` launchers read characters such as `&` again.

## Decision

- bash and zsh: single quotes around anything not plainly safe.
- PowerShell: single quotes, with straight and curly quotes doubled. `" & | < > ^ % !` and a final `\` are refused. Inline JSON, which needs double quotes, is refused with a pointer to the two other methods.
- Everywhere: line breaks, invisible direction characters and values starting with `-` are refused.

## Alternatives

- **Escape by PowerShell version:** the user would have to know theirs, and a mistake would be silent.
- **cmd.exe:** its rules differ again. Left out for now.

## Consequences

A few harmless names are refused in PowerShell. Tests run hostile values through every shell found on the machine; the PowerShell program is configurable.
