# DECISIONS · C-Launcher

> Significant choices and where they stand. Details are in `docs/adr/`. Last reviewed: 2026-12-22 · Loop: loop-006

**Confirmed** means the owner said so. **Proposed** means the builder chose it and the owner can still change it.

## Confirmed by the owner (Loop 001 mission, 2026-12-22)

- **Product:** a terminal-first launch configuration builder, not an embedded terminal.
- **Delivery:** a public GitHub repository, GitHub Pages as a target, and a standalone offline HTML file.
- **Appearance:** simple, effective, compact, terminal-inspired and monochrome. _Monochrome no longer holds since Loop 006: see below._

## Confirmed by the owner (2026-12-22, Loop 001a)

- **GitHub Pages, now:** “active ça. Let's go.” [ADR 0006](docs/adr/0006-github-pages.md)
- **Message:** question the use of `--dangerously-skip-permissions`; bring structure and guardrails.

## Confirmed by the owner (2026-12-22, Loop 003)

- **Deny rules and the sandbox, before more flags:** “go pour la loop 003, les règles deny pis le sandbox”.

## Confirmed by the owner (2026-12-22, Loop 006)

- **A new look:** the owner saw a working mockup, with before and after pictures, and answered “Oui, clairement”. Three numbered steps, risk in colour, the command as a dark block, the reasons at the top, a short bar on phones. [ADR 0008](docs/adr/0008-design.md)
- **Every screen:** “fully responsive, let's go”. The owner added that people do not really launch Claude Code from a phone.
- **Why and for whom, in words:** “un petit peu plus de texte explicatif de pourquoi ça existe […] puis à qui ça s'adresse”. A section on the page and two in the README say it.
- **Open point:** the mockup uses colour, and the Loop 001 mission said monochrome. The owner approved what they saw, not a change of words. [VISION.md](VISION.md) still says monochrome and waits for the owner.

## Proposed

| Choice                                                             | Detail                                           |
| ------------------------------------------------------------------ | ------------------------------------------------ |
| TypeScript without a framework, esbuild, Node's test runner        | [ADR 0001](docs/adr/0001-stack.md)               |
| One self-contained file, committed, locked by a CSP                | [ADR 0002](docs/adr/0002-single-file.md)         |
| The mode is always written; Manual by default; Bypass is confirmed | [ADR 0003](docs/adr/0003-explicit-safe-mode.md)  |
| Remote Control stays a flag                                        | [ADR 0004](docs/adr/0004-remote-control-flag.md) |
| POSIX shells and PowerShell, with refusals in PowerShell           | [ADR 0005](docs/adr/0005-shell-support.md)       |
| Nothing preselected; a required, strict sandbox once it is on      | [ADR 0007](docs/adr/0007-guardrails.md)          |
| Colour only for risk; system fonts; no light and dark switch       | [ADR 0008](docs/adr/0008-design.md)              |
| The reasons to skip permissions at the top, in place of the cards  | [ADR 0008](docs/adr/0008-design.md)              |
| MIT license                                                        | Assumed in the mission; holder's name missing    |
| English for the interface and the repository                       | Assumed in the mission                           |

## Deferred

- **A custom domain:** not asked for.
- **Allow and ask rules, and MCP servers:** planned with Loop 003, left out of the owner's go.
