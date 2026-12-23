# ARCHITECTURE · C-Launcher

> How the system is built and why. Last reviewed: 2026-12-22 · Loop: loop-006

## System context

```mermaid
---
title: System context — C-Launcher
---
flowchart LR
  user(["Person at a computer"])
  subgraph browser["Their browser"]
    page["c-launcher.html<br/>one file, no network"]
  end
  host["GitHub Pages<br/>or a file on disk"]
  subgraph own["Outside C-Launcher"]
    terminal["Their terminal<br/>and Claude Code"]
    docs["Official docs<br/>code.claude.com"]
  end
  host -->|"the same file"| page
  user -->|"chooses"| page
  page -->|"command and JSON:<br/>copy or download"| user
  user -->|"pastes and runs"| terminal
  page -.->|"link, only on click"| docs
```

_Scope: everything around the page in version 0.3.0. Last reviewed: 2026-12-22._ The important line is the one that is missing: nothing goes from the page to the terminal. A person carries the command across, after reading it. The trust boundary is the browser: the page needs no secret and has no permission. GitHub Pages delivers the file and sees visits, but never the choices: the page sends none.

## Components and data flow

```mermaid
---
title: Components — C-Launcher
---
flowchart LR
  subgraph pure["Pure, no DOM"]
    catalog["catalog.ts<br/>options and sources"]
    swaps["swaps.ts<br/>reasons and better modes"]
    rules["rules.ts<br/>deny rules, folders, their traps"]
    shell["shell.ts<br/>quoting and refusals"]
    generate["generate.ts<br/>choices to command, JSON, notes"]
    scope["scope.ts<br/>what the file tools can reach"]
  end
  main["main.ts<br/>form and results"]
  template["index.html + styles.css"]
  build["build.mjs"]
  dist["dist/c-launcher.html"]
  catalog --> generate
  shell --> rules
  shell --> generate
  rules --> generate
  rules --> main
  rules --> scope
  generate --> scope
  scope --> main
  catalog --> main
  generate --> main
  swaps --> main
  main --> build
  template --> build
  build --> dist
```

_Scope: the code in this repository; arrows point to the consumer. Last reviewed: 2026-12-23._ On each change, `main.ts` reads the whole form into a `LaunchConfig` and calls `generate`. The answer has either an output or problems, never both, so a half-valid command cannot be copied. The pure modules must never depend on `main.ts`: that is what lets the unit tests push their output through real shells. Tests are left out of the diagram.

## Layout by screen

```mermaid
---
title: Where the command sits, by screen size and place in the page
---
flowchart TD
  tall{"Window more than 30rem tall?<br/>about 480 px"}
  reached{"Has the page reached step 3,<br/>where the command belongs?"}
  wide{"At least 60rem wide?<br/>about 960 px"}
  rest["At rest in step 3: the whole command,<br/>the way to write it and the notes under it"]
  dockWide["Docked at the bottom of the window:<br/>two lines, a button when there is more"]
  dockSmall["Docked and short: one line and Copy,<br/>one tap opens the rest"]
  tall -->|"no"| rest
  tall -->|"yes"| reached
  reached -->|"yes"| rest
  reached -->|"no"| wide
  wide -->|"yes"| dockWide
  wide -->|"no"| dockSmall
```

_Scope: the states of the command panel in `styles.css` and `main.ts`, version 0.7.0. Last reviewed: 2026-12-23._ The page is one centred column on every screen, 64rem wide at most. Choices sit in grids of three cards, two under 60rem and one under 40rem; the three folder cards stay on one row from 45rem. The command must stay in reach while choosing without covering the choices, so it floats at the bottom of the window and takes under a fifth of it; at the end of the page it stops floating and shows everything. On a short window, such as a phone on its side or a page zoomed to 200%, it never floats. The limits are in `rem`, so they follow the reader's text size and zoom. Smaller steps, for small phones, touch screens and wide monitors, are left out: they change sizes, not the layout.

`main.ts` decides between docked and at rest. On each scroll it reads the position of a mark placed just above the panel, and sets one attribute that the styles follow. The mark is read, not watched by an observer: a jump across it, such as the Home key, would go unseen and leave the command out of the window. Form controls keep a margin under them when they take the focus, so they stop above the docked panel; that margin is on the controls and not on the page, which would scroll each time the focus enters the panel itself.

Two choices only change how the command is written. The terminal sits on the command panel and the method in the card under it. Both are outside the `form` element and belong to it through the `form` attribute, so `main.ts` still reads one form. Light or dark follows the system; the header button sets `data-theme` on the root for the visit and stores nothing.

## Main flow

1. `generate` looks for problems. Any problem means no output, and a message on its field.
2. It builds the settings object once. The flags, the inline JSON and the JSON shown all come from it, so they cannot disagree.
3. Each typed value is refused or quoted for the chosen shell. A deny rule is also refused when the docs say Claude Code would ignore or misread it.
4. With flags, deny rules use `--disallowedTools`. The sandbox has no flag: it goes through `--settings`, and takes the rules with it, because it reads blocked paths from settings.
5. The folder limit has no flag either: its one or two keys travel in the same `--settings` JSON. The other folders are `--add-dir` with flags and `permissions.additionalDirectories` in the JSON. The launch folder is never written: Claude Code knows where it starts. In PowerShell, where inline JSON is refused, a limit asks for the settings file. A typed launch folder is not a setting: it becomes a move at the start of the command, `cd … &&` or, in PowerShell, `Set-Location … -ErrorAction Stop;`, so that Claude does not start when the folder is missing. `scope.ts` turns the same choices into the rows of the scope tree, which `main.ts` draws.
6. The command also comes cut at each option. The page shows the pieces, and lights up the ones that were not in the command before.
7. Copy tries the clipboard, then the older browser command, then selects the text so the user can copy by hand.

## Constraints and trade-offs

| Choice                                        | Why                                            | Cost we accept                                   | Decision                                             |
| --------------------------------------------- | ---------------------------------------------- | ------------------------------------------------ | ---------------------------------------------------- |
| No framework                                  | Small page, readable source                    | Some DOM code by hand                            | [ADR 0001](docs/adr/0001-stack.md)                   |
| One committed HTML file, locked by a CSP hash | Opens from disk, cannot call anywhere          | Rebuild before each commit                       | [ADR 0002](docs/adr/0002-single-file.md)             |
| Mode always written, Bypass confirmed         | A bare `claude` may start in auto              | A slightly longer command                        | [ADR 0003](docs/adr/0003-explicit-safe-mode.md)      |
| Remote Control only as a flag                 | The setting is about every session             | The JSON does not hold every choice              | [ADR 0004](docs/adr/0004-remote-control-flag.md)     |
| Sandbox always required and strict by default | Without that, commands can run with no sandbox | Claude Code refuses to start where it cannot run | [ADR 0007](docs/adr/0007-guardrails.md)              |
| Folder limit by the two official keys         | Holds in every mode; no rule can pass it       | File tools only; PowerShell needs the file       | [ADR 0010](docs/adr/0010-folder-limit.md)            |
| A typed launch folder, no folder picker       | A browser gives no full path; no disk is read  | The visitor pastes a path                        | [ADR 0011](docs/adr/0011-launch-folder-and-scope.md) |
| Some PowerShell values refused                | Windows can pass them wrongly                  | A few valid names are refused; no inline JSON    | [ADR 0005](docs/adr/0005-shell-support.md)           |
| Three colours for risk, system fonts          | Risk at a glance, nothing to download          | The look differs a little between systems        | [ADR 0008](docs/adr/0008-design.md)                  |
| One accent for what can be clicked or chosen  | Where to click, at a glance                    | Two meanings for colour to keep apart            | [ADR 0009](docs/adr/0009-interface.md)               |
| One column, the command docked at the bottom  | One axis, and the result always in view        | The panel covers up to a fifth of the window     | [ADR 0009](docs/adr/0009-interface.md)               |

## Where things live

| Path          | Responsibility                                            |
| ------------- | --------------------------------------------------------- |
| `src/`        | The page and its logic                                    |
| `scripts/`    | Build, local server, unit test runner                     |
| `tests/unit/` | Logic, real shells, extract of the public settings schema |
| `tests/e2e/`  | The built file in a real browser, from disk and served    |
| `dist/`       | The file people open                                      |
