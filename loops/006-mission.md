# Loop 006 — Design and responsive layout · C-Launcher

> Mission rendered by loop0 · 2026-12-22 · save as `loops/006-mission.md` before building
> Project: `c-launcher` · Loop: `loop-006` · Repository: existing — inspect before changing · Size: medium

## Objective
Make the page easier to read and to use on any screen, without changing what it generates: a clear order of choices, risk visible at a glance, the command as the centre of the page, and a layout that holds from a small phone to a wide monitor.

## Context
- Version 0.3.0 is online: permission mode, deny rules, Bash sandbox, model, Remote Control; one HTML file built from TypeScript, no framework.
- Measured on 2026-12-22 before this loop: seven boxes of equal weight; monospace everywhere; no colour; the form is 2,151 px tall on a 1440 px screen; on a 390 px phone the sticky command box is 133 px at rest and 181 px with a long command.
- A working mockup was built outside the repository and shown to the owner on 2026-12-22, with before and after pictures. Twelve automated accessibility scans of it found nothing.
- Known weak points of the mockup: a taller opening (first choice at 511 px instead of 188 on desktop, 531 instead of 406 on a phone), the changed-part highlight guessed from the text, browser tests not adapted.

## Request (user’s words)
> Ok Jaime ca. Comment tu pourrais solidement optimizer le UI et le design?
> 
> (after seeing the mockup and the question "Veux-tu que je lance cette loop design pour mettre la maquette sur la page publique ?")
> 
> Oui, clairement, mais moi, ce public, aussi que ça soit fully responsive, que ça soit fully responsive aussi sur mobile, mais quoique, on lance pas vraiment de Claude Code sur des mobiles. Mais oui, fully responsive, let's go, lance les travaux.

## The promise — mandatory
The product's promise makes these mandatory. They are in scope even if the loop is small.

- No request, no storage, one file that works offline; the Content Security Policy stays as strict as it is
- Never preselect a risky mode, and never let the design make a choice look safer than it is: colour is never the only cue, and no wording or picture suggests isolation
- The same choices give exactly the same command and JSON as before
- WCAG 2.2 AA in light and dark: keyboard, visible focus, contrast, reflow

## Decisions
### Confirmed by the user — requirements
- **Direction:** The mockup shown on 2026-12-22: three numbered steps, risk in colour, the command as a dark block, the reasons at the top, a compact bar on phones — The owner saw it and answered: Oui, clairement.
- **Responsive:** Fully responsive, phones included — The owner's words. The page is public.
- **Publication:** Publish on the public page through the existing CI — The owner said go to the question that named the public page.

### Proposed — recommendations, not confirmed; you may revisit them with a stated reason
- **Colour:** Colour means risk and nothing else: no brand colour — A second meaning would weaken the first. The project is independent and should not borrow a brand.
- **Type:** System fonts only: sans-serif for prose, monospace for code and commands — A web font would need a request or weigh on the single file.
- **Reasons:** The five reasons move to the opening as buttons; the cards lower in the page go — The headline asks a question; the answer should be next to it, once.
- **Theme:** Light or dark follows the system; no switch — A switch would need storage to be remembered.

### Assumed — revisit if the environment says otherwise
- **Loop number:** 006, outside the roadmap order; 002, 004 and 005 keep their subjects — A design loop was not in the roadmap.
- **Phones:** On a phone the page is for reading, choosing and copying; the command bar stays small and opens on demand — The owner noted that people do not really launch Claude Code from a phone.

## Carried over — not finished
These items were not completed according to the previous report. They are not done.

- Usability test with a real person, starting from the public link
- Owner: acceptance of loops 001a and 003
- Owner: copyright holder's name in LICENSE
- Owner: confirm or change the proposed decisions, ADR 0007 included
- Owner, repository settings: private vulnerability reporting, and CI required before merging
- Owner: pull request 1 from Dependabot
- Sandbox on macOS; deny rules with Claude Code on Windows and in Bypass mode
- Firefox, Safari, a real phone, a real session with Remote Control on
- A failing check stopping the publication, and the share preview: not checked
- Allow and ask rules, and MCP files

## Scope
- Three numbered steps (mode, guardrails, session) instead of seven equal boxes
- Risk levels in colour with the word always written; Bypass visibly different once chosen
- The command as a dark block with one large copy button, the terminal and method choices on it, a live summary of the choices, and the part that just changed lit for a moment
- The five reasons at the top of the page, each one click; the opening kept short enough that choices start on the first screen
- System sans-serif for prose, monospace for code only
- Fully responsive from 320 px to wide monitors: phone upright and on its side, tablet, laptop; no sideways scrolling; readable at 200% zoom
- Phones: a compact bar with the summary, the command on one line and Copy; one tap opens the full command and its choices
- Forced colours (Windows high contrast) and reduced motion respected
- The changed-part highlight driven by the generator, not guessed from the text
- Browser tests adapted to the new page and extended with a sweep over screen widths
- Share image, screenshots, documents, a decision record for the design rules, devlog; version 0.4.0
- Publish through the existing CI

## Out of scope
- New options or flags (Loop 002), profiles and import (Loop 004)
- Any change to the commands or JSON the page gives
- Web fonts, icons from a library or any external asset
- A light and dark switch
- Other languages
- Repository settings

## Loop contract
Follow the loop described in `LOOP.md` at the repository root: **Mission** → **Discover** → **Plan** → **Build** → **Validate** → **Document** → **Report**. If `LOOP.md` is missing, say so in your report and follow these steps anyway.

For this loop:
- **Discover:** Keep the measurements of version 0.3.0 to compare after: form height, first choice position, phone bar height
- **Validate:** Screenshot sweep over the widths, in both themes, and look at each picture Go through every form in a real browser at phone and desktop size Run the same series of clicks on the 0.3.0 page and the new one and compare command and JSON
- **Document:** Record the design rules as a decision (ADR 0008): colour means risk, system fonts, command block, phone bar Before and after pictures in the devlog

## Acceptance criteria
- [ ] Experience: On a 1280 by 720 laptop and on a 390 by 844 phone, the first screen shows the headline, the first two modes and the Copy button without scrolling
- [ ] Experience: One click on a reason sets the mode, says why, and the command changes in view
- [ ] Experience: A person can tell which modes are riskier without reading the descriptions: colour and the written word agree
- [ ] Experience: On a phone the command bar takes at most a fifth of the screen while choosing, and the full command is one tap away
- [ ] Experience: No sideways scrolling at any width from 320 px up, and nothing is cut off at 200% zoom
- [ ] Experience: Everything works with the keyboard alone, with a visible focus
- [ ] The generator's existing unit tests pass unchanged, and the old and the new page give the same command and JSON for the same series of clicks
- [ ] A sweep at 320, 360, 390, 414, 600, 768, 834, 1024, 1280, 1440 and 1920 px wide, light and dark: no sideways scrolling, no clipped or overlapping control, and the screenshots are looked at one by one
- [ ] A phone on its side (844 by 390) leaves the form usable: the bar does not cover it
- [ ] No accessibility violation found by axe in light and dark, with every conditional field open, at desktop and phone widths
- [ ] Risk colours meet AA contrast in both themes, and each level is also written in words
- [ ] The keyboard-only test passes, including the controls on the command block
- [ ] Forced colours and reduced motion are checked by emulation: every control stays visible and nothing animates
- [ ] The page still makes no request and its Content Security Policy is as strict; the file size is reported
- [ ] Unit, browser and accessibility tests pass from disk, locally served, and on the public address after publication
- [ ] The share image matches the new look
- [ ] Real use: every form and main flow done in a real browser, as a user would (not only through tests that call the code directly), with screenshots or transcripts in the devlog; what is handed to the user to use (a link, a command, a password) is tried exactly as it is written to them; if that cannot run here, the check is `not_run`, carried over and named in the summary.
- [ ] This mission is saved as `loops/006-mission.md` and the report as `loops/006-report.json`.
- [ ] The project documents listed in `LOOP.md` and their diagrams are updated wherever this loop changed what they describe.
- [ ] If the devlog standard is on: `devlog/loop-006.html` tells this loop and is linked from `devlog/index.html`.

## Risks and unknowns
- A nicer look can read as safer: the colours and the summary must not suggest protection that is not there
- Controls placed on the command block sit outside the form and must still drive the same generator
- A sticky bar on small screens can cover content or fight the on-screen keyboard
- System fonts differ between Windows, macOS, Android and Linux: the layout must not depend on exact text widths
- Chromium is the only engine tested here: Firefox and Safari stay unchecked

## Honest reporting
The honest reporting rules in `LOOP.md` apply: a test is `passed` only if you ran it and saw it pass; anything not executed is `not_run`. Only the user accepts a loop.

## Report
Write `loops/006-report.json` (format in `LOOP.md`), starting from these values, then give the user a short summary. Do not add a status or acceptance field.

```json
{
  "schemaVersion": "loop0.report/1",
  "projectId": "c-launcher",
  "loopId": "loop-006"
}
```
