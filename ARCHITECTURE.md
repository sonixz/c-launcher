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
    rules["rules.ts<br/>deny rules and their traps"]
    shell["shell.ts<br/>quoting and refusals"]
    generate["generate.ts<br/>choices to command, JSON, notes"]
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
  catalog --> main
  generate --> main
  swaps --> main
  main --> build
  template --> build
  build --> dist
```

_Scope: the code in this repository; arrows point to the consumer. Last reviewed: 2026-12-22._ On each change, `main.ts` reads the whole form into a `LaunchConfig` and calls `generate`. The answer has either an output or problems, never both, so a half-valid command cannot be copied. The pure modules must never depend on `main.ts`: that is what lets the unit tests push their output through real shells. Tests are left out of the diagram.

## Layout by screen

```mermaid
---
title: Where the command sits, by screen size
---
flowchart TD
  wide{"At least 60rem wide?<br/>about 960 px"}
  tall{"More than 30rem tall?<br/>about 480 px"}
  beside["Two columns: the command stays<br/>beside the choices"]
  bar["One column: a short bar at the bottom,<br/>one tap opens the whole command"]
  inline["One column: the command takes<br/>its place after the form"]
  wide -->|"yes"| beside
  wide -->|"no"| tall
  tall -->|"yes"| bar
  tall -->|"no"| inline
```

_Scope: the three layouts in `styles.css`, version 0.4.0. Last reviewed: 2026-12-22._ The command must stay in reach while choosing, without covering the choices. Beside them when there is room; in a bar that takes under a fifth of a phone screen otherwise; and out of the way on a short screen, such as a phone on its side or a page zoomed to 200%. The limits are in `rem`, so they follow the reader's text size and zoom. Smaller steps, for small phones, touch screens and wide monitors, are left out: they change sizes, not the layout.

The command block holds the two choices that only change how the command is written, the terminal and the method. They sit outside the `form` element and belong to it through the `form` attribute, so `main.ts` still reads one form.

## Main flow

1. `generate` looks for problems. Any problem means no output, and a message on its field.
2. It builds the settings object once. The flags, the inline JSON and the JSON shown all come from it, so they cannot disagree.
3. Each typed value is refused or quoted for the chosen shell. A deny rule is also refused when the docs say Claude Code would ignore or misread it.
4. With flags, deny rules use `--disallowedTools`. The sandbox has no flag: it goes through `--settings`, and takes the rules with it, because it reads blocked paths from settings.
5. The command also comes cut at each option. The page shows the pieces, and lights up the ones that were not in the command before.
6. Copy tries the clipboard, then the older browser command, then selects the text so the user can copy by hand.

## Constraints and trade-offs

| Choice                                        | Why                                            | Cost we accept                                   | Decision                                         |
| --------------------------------------------- | ---------------------------------------------- | ------------------------------------------------ | ------------------------------------------------ |
| No framework                                  | Small page, readable source                    | Some DOM code by hand                            | [ADR 0001](docs/adr/0001-stack.md)               |
| One committed HTML file, locked by a CSP hash | Opens from disk, cannot call anywhere          | Rebuild before each commit                       | [ADR 0002](docs/adr/0002-single-file.md)         |
| Mode always written, Bypass confirmed         | A bare `claude` may start in auto              | A slightly longer command                        | [ADR 0003](docs/adr/0003-explicit-safe-mode.md)  |
| Remote Control only as a flag                 | The setting is about every session             | The JSON does not hold every choice              | [ADR 0004](docs/adr/0004-remote-control-flag.md) |
| Sandbox always required and strict by default | Without that, commands can run with no sandbox | Claude Code refuses to start where it cannot run | [ADR 0007](docs/adr/0007-guardrails.md)          |
| Some PowerShell values refused                | Windows can pass them wrongly                  | A few valid names are refused; no inline JSON    | [ADR 0005](docs/adr/0005-shell-support.md)       |
| Colour only for risk, system fonts            | Risk at a glance, nothing to download          | The look differs a little between systems        | [ADR 0008](docs/adr/0008-design.md)              |

## Where things live

| Path          | Responsibility                                            |
| ------------- | --------------------------------------------------------- |
| `src/`        | The page and its logic                                    |
| `scripts/`    | Build, local server, unit test runner                     |
| `tests/unit/` | Logic, real shells, extract of the public settings schema |
| `tests/e2e/`  | The built file in a real browser, from disk and served    |
| `dist/`       | The file people open                                      |
