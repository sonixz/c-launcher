# DECISIONS · C-Launcher

> Significant choices and where they stand. Details are in `docs/adr/`. Last reviewed: 2026-12-22 · Loop: loop-001a

**Confirmed** means the owner said so. **Proposed** means the builder chose it and the owner can still change it.

## Confirmed by the owner (Loop 001 mission, 2026-12-22)

- **Product:** a terminal-first launch configuration builder, not an embedded terminal.
- **Delivery:** a public GitHub repository, GitHub Pages as a target, and a standalone offline HTML file.
- **Appearance:** simple, effective, compact, terminal-inspired and monochrome.

## Confirmed by the owner (2026-12-22, Loop 001a)

- **GitHub Pages, now:** “active ça. Let's go.” [ADR 0006](docs/adr/0006-github-pages.md)
- **Message:** question the use of `--dangerously-skip-permissions`; bring structure and guardrails.

## Proposed

| Choice                                                             | Detail                                           |
| ------------------------------------------------------------------ | ------------------------------------------------ |
| TypeScript without a framework, esbuild, Node's test runner        | [ADR 0001](docs/adr/0001-stack.md)               |
| One self-contained file, committed, locked by a CSP                | [ADR 0002](docs/adr/0002-single-file.md)         |
| The mode is always written; Manual by default; Bypass is confirmed | [ADR 0003](docs/adr/0003-explicit-safe-mode.md)  |
| Remote Control stays a flag                                        | [ADR 0004](docs/adr/0004-remote-control-flag.md) |
| POSIX shells and PowerShell, with refusals in PowerShell           | [ADR 0005](docs/adr/0005-shell-support.md)       |
| MIT license                                                        | Assumed in the mission; holder's name missing    |
| English for the interface and the repository                       | Assumed in the mission                           |

## Deferred

- **A custom domain:** not asked for.
