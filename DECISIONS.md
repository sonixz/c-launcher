# DECISIONS · C-Launcher

> Significant choices and where they stand. Details are in `docs/adr/`. Last reviewed: 2026-12-23 · Loop: loop-007a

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

## Confirmed by the owner (2026-12-22, Loop 006a)

- **The interface of Loop 006 was not good enough:** “j'aime pas l'interface […] elle est pas tant intuitive. Je sais comme pas trop cliquer, c'est pas ligne, j'ai pas de gestion de contraste. Il y a du texte en bas”.
- **What to do:** “Mets les choses centrées, assure-toi que c'est clean, là, que les gens savent où cliquer, puis ils savent c'est quoi le purpose de ça”. And to work much harder on it: “au moins x10 de ce que je vois”.
- **How this was read, not confirmed:** “c'est pas ligne” as “it is not aligned”; “gestion de contraste” as both weak contrast and no way to change the theme. How each point was answered is proposed: [ADR 0009](docs/adr/0009-interface.md).
- **Open point, unchanged:** [VISION.md](VISION.md) still says monochrome. The page now uses one accent colour and three risk colours.

## Confirmed by the owner (2026-12-23, Loop 007)

- **The interface of Loop 006a:** “j'adore ça”, then “J'adore la dernière version. Fait qu'écoute, on continue ça.” Said of the page as a whole; the rules of [ADR 0009](docs/adr/0009-interface.md) were not gone through one by one.
- **Folders in the page and its JSON:** “tu peux lire ce répertoire-là, mais tu denies tout le reste. Ou tu peux lire et écrire dans ce répertoire-là, et tu peux lire dans tout le reste, mais tu denies le write”, and one more folder to read and write. Then: “Lance-moi ce loop-là […] Intègre la gestion des chemins avec les permissions”.
- **The small version first:** the folder cards and the other folders now; an editor for allow and ask rules later.
- **How it is built is proposed:** [ADR 0010](docs/adr/0010-folder-limit.md).

## Confirmed by the owner (2026-12-23, Loop 007a)

- **A launch folder, typed:** the owner asked for an “Open Local Folder” button to pick full paths. Told that a browser gives a page no full path, they chose: “Ouais, ajoute launch folder directement. Let's go.”
- **A view of the permissions:** “J'aimerais ça peut-être même visualiser les permissions, visualiser peut-être le tree”. A wish, built as a small tree of the scope.
- **How both are built is proposed:** [ADR 0011](docs/adr/0011-launch-folder-and-scope.md).

## Proposed

| Choice                                                              | Detail                                               |
| ------------------------------------------------------------------- | ---------------------------------------------------- |
| TypeScript without a framework, esbuild, Node's test runner         | [ADR 0001](docs/adr/0001-stack.md)                   |
| One self-contained file, committed, locked by a CSP                 | [ADR 0002](docs/adr/0002-single-file.md)             |
| The mode is always written; Manual by default; Bypass is confirmed  | [ADR 0003](docs/adr/0003-explicit-safe-mode.md)      |
| Remote Control stays a flag                                         | [ADR 0004](docs/adr/0004-remote-control-flag.md)     |
| POSIX shells and PowerShell, with refusals in PowerShell            | [ADR 0005](docs/adr/0005-shell-support.md)           |
| Nothing preselected; a required, strict sandbox once it is on       | [ADR 0007](docs/adr/0007-guardrails.md)              |
| Three colours for risk, with the word written; system fonts         | [ADR 0008](docs/adr/0008-design.md)                  |
| One accent colour for what can be clicked and what is chosen        | [ADR 0009](docs/adr/0009-interface.md)               |
| One centred column; the command docked at the bottom of the window  | [ADR 0009](docs/adr/0009-interface.md)               |
| The reasons to skip permissions on the mode cards; three steps      | [ADR 0009](docs/adr/0009-interface.md)               |
| A theme button for the visit, with nothing stored                   | [ADR 0009](docs/adr/0009-interface.md)               |
| The folder limit: two official keys, three cards, typed folders     | [ADR 0010](docs/adr/0010-folder-limit.md)            |
| The launch folder as a move before the command; a tree of the scope | [ADR 0011](docs/adr/0011-launch-folder-and-scope.md) |
| MIT license                                                         | Assumed in the mission; holder's name missing        |
| English for the interface and the repository                        | Assumed in the mission                               |

## Deferred

- **A custom domain:** not asked for.
- **Allow and ask rules, and MCP servers:** planned with Loop 003, left out of the owner's go.
