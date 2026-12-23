# PRODUCT · C-Launcher

> The problem, the users and how the product serves them. [VISION.md](VISION.md) says why it exists. Last reviewed: 2026-12-22 · Loop: loop-006

## Problem

Prompts interrupt, so people turn them all off with `--dangerously-skip-permissions`. That gives up most safety checks to remove one annoyance, when a smaller step often solves it. How many people do this is not known: it is the owner's observation.

Choosing better is not easy either. The same choice can be a flag or a settings key, and the two do not always behave alike. Two examples from the official docs, read on 2026-12-22:

- Since 2.1.283, a bare `claude` starts in auto mode in a terminal. Someone who expects to be asked has to say so.
- `auto` and `bypassPermissions` are ignored in a project's settings file, but work as flags.

Today people read the docs, copy commands from others, or use a settings generator.

## Users

| Who                                | Situation                                           | What they need                              |
| ---------------------------------- | --------------------------------------------------- | ------------------------------------------- |
| Someone who launches with the flag | Wants fewer prompts, not zero checks                | The smaller step that answers their reason  |
| Someone new to Claude Code         | Wants to start without giving away too much         | A safe command and what it allows           |
| A regular user                     | Repeats the same choices, or forgets the exact flag | The right flag, quoted for their shell      |
| Someone helping others get started | Has to explain a command they share                 | A source to point to, and the risk in words |

These profiles are assumptions: no user has been interviewed yet. The page and the README name the same four, under “Who it is for”.

## Value proposition

A better launch command for each reason to skip permissions, from a link, with the guardrail you keep, stronger ones a click away, and a link to the official page.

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
  need["Need: fewer interruptions,<br/>without giving up every check"] --> choose["Action 1: pick a mode card,<br/>by the reason written on it"]
  choose --> guard["Action 2, optional: add deny rules<br/>or the sandbox"]
  guard --> read["Action 3: read the command<br/>and its warnings"]
  read --> copy["Action 4: copy or download"]
  copy --> result["Result: a valid command<br/>in the user's own terminal"]
  result --> benefit["Benefit: they know<br/>what Claude may do"]
```

_Scope: the main use of version 0.6.0. Last reviewed: 2026-12-23._ It starts from a public link, on any screen, with a valid safe command already in view, so nobody installs anything or faces an empty form. The first screen says what the page is and where to start. The first action is one click on a card: each mode carries the reason it answers, such as “It asks me too often”, its risk and what it does, and the page says what that choice changes. Picking the mode must feel effortless; the guardrails, model, Remote Control and the rest are optional. The journey stops at the copy: the product never runs the command, and cannot know what happens next.

## Goals

| Goal                                 | How we will know                                                  | Target                                |
| ------------------------------------ | ----------------------------------------------------------------- | ------------------------------------- |
| A newcomer gets a safe command alone | [Usability test](docs/usability-test.md), without help            | 4 of 5 people (assumption)            |
| Commands work as shown               | Generated commands tried with the real CLI at each catalog change | All of them                           |
| Explanations stay true               | Check date on every catalog entry                                 | Under 60 days at release (assumption) |
| The page holds on any screen         | Browser test over screen sizes from 320 to 2560 px wide           | No sideways scrolling, nothing cut    |
| A visitor knows where to start       | [Usability test](docs/usability-test.md): where they hesitated    | No hesitation before the first click  |

## Non-goals

- Running Claude, or replacing the official docs.
- Covering every option at once: the order is in [BACKLOG.md](BACKLOG.md).

## Principles

- Always show a valid command, or say what to fix. Never a half-valid one.
- Refuse a rule that would do nothing, and say what to write. A false guardrail is worse than none.
- Announce what is missing in words, not with inert buttons.
- Each choice is made in one place. A second control for the same thing makes people wonder where to click.
- A limit is named for what it holds. The folder limit holds “Claude's file tools”, and its card says that shell commands are not included.
- Green, amber and red mean risk and nothing else, and the word is always written next to them. One accent colour marks what can be clicked and what is chosen; it never sits on a risk label, and the riskiest choice stays red once chosen. The look must never make a choice seem safer than it is.

## Assumptions and risks

| Assumption                                            | Status     | Cheapest test                                 |
| ----------------------------------------------------- | ---------- | --------------------------------------------- |
| People prefer a builder to editing by hand (riskiest) | assumption | The usability test, then ask if they'd return |
| An explained command is a reason to pick this tool    | assumption | Show it next to a settings generator          |
| People will swap the flag for a mode they understand  | assumption | Show the page to someone who uses the flag    |
