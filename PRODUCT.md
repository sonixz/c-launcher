# PRODUCT · C-Launcher

> The problem, the users and how the product serves them. [VISION.md](VISION.md) says why it exists. Last reviewed: 2026-12-22 · Loop: loop-001

## Problem

The same choice can be a flag or a settings key, and the two do not always behave alike. Two examples from the official docs, read on 2026-12-22:

- Since 2.1.283, a bare `claude` starts in auto mode in a terminal. Someone who expects to be asked has to say so.
- `auto` and `bypassPermissions` are ignored in a project's settings file, but work as flags.

Today people read the docs, copy commands from others, or use a settings generator.

## Users

| Who                                | Situation                                           | What they need                              |
| ---------------------------------- | --------------------------------------------------- | ------------------------------------------- |
| Someone new to Claude Code         | Wants to start without giving away too much         | A safe command and what it allows           |
| A regular user                     | Repeats the same choices, or forgets the exact flag | The right flag, quoted for their shell      |
| Someone helping others get started | Has to explain a command they share                 | A source to point to, and the risk in words |

These profiles are assumptions: no user has been interviewed yet.

## Value proposition

The launch command first, the JSON second, with each choice explained next to it and linked to its source.

**Similar tools.** Several generators already build the settings file. Seen on 2026-12-22:

- [Kanaries](https://docs.kanaries.net/tools/claude-code-permissions-generator) (page opened) generates, audits and tests permission rules, and names the version it targets.
- [Hidekazu Konishi's builder](https://hidekazu-konishi.com/tools/claude_code_settings_permissions_builder_tool.html) (page opened) builds and checks permission rules.
- InventiveHQ's Config Generator appears in search results as building settings, CLAUDE.md and MCP files. Its site refused our automated visit, so we did not check it.
- Tecyfy, named in the mission, did not appear in our search.

So settings JSON alone is not a difference, and neither is naming a version. What we bet on is the launch command and its explanations. We have not tested these tools in depth.

## User journey

```mermaid
---
title: User journey — first safe launch command
---
flowchart LR
  need["Need: start Claude Code<br/>without allowing too much"] --> choose["Action 1: pick a<br/>permission mode"]
  choose --> read["Action 2: read the command<br/>and its warnings"]
  read --> copy["Action 3: copy or download"]
  copy --> result["Result: a valid command<br/>in the user's own terminal"]
  result --> benefit["Benefit: they know<br/>what Claude may do"]
```

_Scope: the main use of version 0.1.0. Last reviewed: 2026-12-22._ It starts with a valid safe command already on screen, so nobody faces an empty form. Picking the mode must feel effortless; model, Remote Control and the rest are optional. The journey stops at the copy: the product never runs the command, and cannot know what happens next.

## Goals

| Goal                                 | How we will know                                                  | Target                                |
| ------------------------------------ | ----------------------------------------------------------------- | ------------------------------------- |
| A newcomer gets a safe command alone | [Usability test](docs/usability-test.md), without help            | 4 of 5 people (assumption)            |
| Commands work as shown               | Generated commands tried with the real CLI at each catalog change | All of them                           |
| Explanations stay true               | Check date on every catalog entry                                 | Under 60 days at release (assumption) |

## Non-goals

- Running Claude, or replacing the official docs.
- Covering every option at once: the order is in [BACKLOG.md](BACKLOG.md).

## Principles

- Always show a valid command, or say what to fix. Never a half-valid one.
- Announce what is missing in words, not with inert buttons.

## Assumptions and risks

| Assumption                                            | Status     | Cheapest test                                 |
| ----------------------------------------------------- | ---------- | --------------------------------------------- |
| People prefer a builder to editing by hand (riskiest) | assumption | The usability test, then ask if they'd return |
| An explained command is a reason to pick this tool    | assumption | Show it next to a settings generator          |
| Opening a downloaded HTML file feels normal           | assumption | Watch the first minute of the test            |
