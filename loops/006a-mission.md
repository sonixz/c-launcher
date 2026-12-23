# Loop 006a — Interface, second pass: centred, one accent, a clear first click · C-Launcher

> Mission rendered by loop0 · 2026-12-23 · save as `loops/006a-mission.md` before building
> Project: `c-launcher` · Loop: `loop-006a` · Repository: existing — inspect before changing · Size: medium

## Objective
Redo the look and the layout of the page so that a first-time visitor knows within seconds what the page is for and where to click, without changing what it generates. One centred column, one place for each choice, one accent colour for what can be clicked and what is chosen, strong contrast between page, cards and command, and a lower part that reads as a few tidy blocks instead of a wall of text.

## Context
- Version 0.4.1 is online (Loop 006): three steps on the left, the command block on the right, reasons as chips above, long prose sections below.
- Looked at on 2026-12-22 at 1440 by 900 and 390 by 844: the opening is aligned left with the right half empty; the two columns have very different heights, so the right one is blank for about 3,000 px; nothing but the Copy button stands out, and chips, rows, tabs and links share the same grey outline; the mode can be chosen in two places (chips and rows); the lower third is four prose sections in half-width columns.
- The owner's message was dictated: "c'est pas ligne" is read as "it is not aligned", and "j'ai pas de gestion de contraste" as both weak visual contrast and no way to change the theme. Both readings are covered.
- Loop 006 wrote ADR 0008 with the rule "colour means risk, and nothing else". That rule is proposed, not confirmed, and the owner's feedback contradicts its result: this loop proposes to change it.
- The owner asked in Loop 006 for a short text that says why the page exists and who it is for. That content stays; its presentation changes.

## Request (user’s words)
> J'aime le projet, mais là, j'aime pas l'interface. on l'a comme amélioré, mais elle est pas tant intuitive. Je sais comme pas trop cliquer, c'est pas ligne, j'ai pas de gestion de contraste. Il y a du texte en bas, écoute, t'es sur Fable 5.2 extra, là, travaille vraiment plus fort que ça, là, au moins x10 de ce que je vois, là. Mets les choses centrées, assure-toi que c'est clean, là, que les gens savent où cliquer, puis ils savent c'est quoi le purpose de ça, là, ok?

## The promise — mandatory
The product's promise makes these mandatory. They are in scope even if the loop is small.

- No request, no storage, one file that works offline; the Content Security Policy stays as strict as it is. A theme chosen by hand is not remembered
- Never preselect a risky mode, and never let the design make a choice look safer than it is: risk keeps its own colours and its written word, the accent never marks safety, and no wording or picture suggests isolation
- The same choices give exactly the same command and JSON as version 0.4.1
- WCAG 2.2 AA in light and dark: keyboard, visible focus, contrast, reflow
- What each guardrail leaves open stays next to the command: the notes and the limits are not folded away

## Decisions
### Confirmed by the user — requirements
- **What to fix:** Centre the page, make it clean, make it obvious where to click and what the page is for, handle contrast, tidy the text at the bottom — The owner's words on 2026-12-22.
- **Effort:** A real redesign, not a touch-up — The owner's words: at least ten times what is there.

### Proposed — recommendations, not confirmed; you may revisit them with a stated reason
- **Colour:** One accent colour marks what can be clicked and what is chosen; green, amber and red keep meaning risk, with the word written. This replaces "colour means risk only" — Without an accent nothing says where to click, which is the owner's first complaint. Blue is kept away from the three risk colours.
- **Layout:** One centred column on every screen, with the command in a bar fixed at the bottom of the window that takes its place at the end of the page. This replaces the two columns — Two columns of unequal height left half the screen empty and nothing on one axis. A bar at the bottom is the pattern of a configurator: choose above, result and button below.
- **One place per choice:** The reasons to skip permissions move onto the mode cards: each card carries its reason, its name, its risk and what it does. The chips at the top go — Chips and rows chose the same thing in two places, which is why it was unclear where to click.
- **Steps:** Three numbered steps: how much Claude does alone, what should never happen, copy the command. Model, Remote Control and version become an optional block without a number — The last step is the result, so the numbering says how the page ends.
- **Theme:** Light or dark still follows the system, and a button in the header switches it for the visit. The choice is not stored — Covers the reading of "no contrast management" as a missing control, without breaking the no-storage promise.
- **Lower part:** Limits as four cards (what it stops, what it leaves open), why and for whom as short cards, and the settings-file notes, the missing features and the catalog as folded sections — Same content, a few blocks to scan instead of four prose sections.

### Assumed — revisit if the environment says otherwise
- **Loop id:** 006a, a follow-up of the design loop — LOOP.md gives a letter to a follow-up loop.
- **Publication:** Publish on the public page through the existing CI once every check passes — The owner judged the public page and asked for it to be fixed; Loop 006 was published the same way with their go.

### Deferred — do not build now
- **VISION.md:** Not edited. It still says monochrome — Only the owner changes it; the question was asked twice and is still open.

## Carried over — not finished
These items were not completed according to the previous report. They are not done.

- Owner: acceptance of loops 001a, 003 and 006
- Owner: copyright holder's name in LICENSE
- Owner: confirm or change the proposed decisions, ADR 0007 and ADR 0008 included
- Owner: say whether "monochrome" in VISION.md changes
- Owner, repository settings: private vulnerability reporting, and CI required before merging
- Owner: pull request 1 from Dependabot
- Usability test with a real person, starting from the public link
- Firefox, Safari, a real phone and tablet, Windows high-contrast mode, real browser zoom at 200%
- Sandbox on macOS; deny rules with Claude Code on Windows and in Bypass mode; a real session with Remote Control on
- A failing check stopping the publication, and the share preview on a real network: not checked
- Second Brain: nothing of Loop 006 is recorded, the server did not connect

## Scope
- A centred opening that says what the page is in one line above the headline and what to do in one sentence under it
- Step 1 as a grid of six mode cards, each with its reason in the visitor's words, its name, its risk level and what it does; the whole card is the target; the answer to the reason and the Bypass confirmation sit right under the grid
- Step 2 as a grid of deny-rule cards with the visitor's own rules as the sixth cell, and the sandbox as one wide card with a switch
- An optional block for model, Remote Control and version, three cards in a row
- Step 3: the command in a dark panel with the summary, the terminal choice and one accent Copy button; under it the way to write it, the notes and the settings JSON
- The command panel stays fixed at the bottom of the window while choosing, on every screen, compact on small ones, and rests in step 3 when the visitor gets there
- One accent colour with hover, focus and chosen states on every control; risk colours unchanged in meaning
- A header button that switches light and dark for the visit
- Limits, why, who and reference redesigned as cards and folded sections; navigation links open the folded section they point to
- Browser tests rewritten for the new page, with the sweep over sizes kept
- Share image, screenshots, documents, a decision record that supersedes the changed rules of ADR 0008, devlog; version 0.5.0
- Publish through the existing CI

## Out of scope
- New options or flags (Loop 002), profiles and import (Loop 004)
- Any change to the commands or JSON the page gives, to the catalog or to the generator
- Web fonts, icon libraries or any external asset
- Remembering the theme or any other choice
- Other languages
- Repository settings
- Editing VISION.md

## Loop contract
Follow the loop described in `LOOP.md` at the repository root: **Mission** → **Discover** → **Plan** → **Build** → **Validate** → **Document** → **Report**. If `LOOP.md` is missing, say so in your report and follow these steps anyway.

For this loop:
- **Discover:** Keep pictures and measurements of version 0.4.1 to compare after: first choice position, page height, command bar height
- **Plan:** Tune the colour tokens with measured contrast before writing the styles
- **Validate:** Screenshot sweep over the sizes in both themes, and look at each picture; iterate on what looks wrong before reporting Go through every choice in a real browser at desktop and phone size, copy the command and run it in Claude Code Run the same series of clicks on the 0.4.1 page and the new one and compare command and JSON
- **Document:** Record the changed design rules as ADR 0009, which supersedes the colour, layout, reasons and theme rules of ADR 0008 Update the layout diagram in ARCHITECTURE.md and the conventions in CLAUDE.md

## Acceptance criteria
- [ ] Experience: On a 1280 by 720 laptop the first screen shows, without scrolling: what the page is, the headline, "Step 1 of 3", the first row of mode cards and the Copy button
- [ ] Experience: On a 390 by 844 phone the first screen shows the headline, what to do, the start of step 1 and the Copy button
- [ ] Experience: Each choice is made in one place: there is no second control that sets the same thing
- [ ] Experience: One click on a card picks it: the card takes the accent colour and a filled mark, and the command at the bottom changes in view
- [ ] Experience: Everything that can be clicked shows it: a pointer, a hover state, and a focus ring; nothing that cannot be clicked uses the accent
- [ ] Experience: On a wide screen the left and right margins are equal and every block starts and ends on the same two edges
- [ ] Experience: Below the command no paragraph runs wider than about 75 characters, and the settings-file notes, the missing features and the catalog are folded until asked for
- [ ] Experience: The visitor never has to scroll back up to see the command: it is at the bottom of the window from the first screen to step 3
- [ ] The generator's unit tests pass unchanged, and the 0.4.1 page and the new page give the same command and JSON for the same 300 seeded series of choices
- [ ] A sweep at 320, 360, 390, 414, 600, 768, 834, 1024, 1280, 1440, 1920 and 2560 px wide, light and dark: no sideways scrolling, nothing sticking out, no target under 24 px, and the screenshots are looked at one by one
- [ ] Measured on the built page: the main column is centred to the pixel at 1280, 1440 and 1920 px, and the cards of each grid share the same left and right edges as the command panel
- [ ] Contrast measured in both themes: text and accent on their backgrounds at 4.5 to 1 or more, the borders of controls and the chosen state at 3 to 1 or more
- [ ] No accessibility violation found by axe in light and dark, with every conditional field open and every folded section open, at desktop, tablet and phone widths, and with the theme switched by the button
- [ ] The keyboard-only test passes: every card, the theme button, the command panel and its choices, with a visible focus
- [ ] A phone on its side (844 by 390) leaves the form usable: the command panel is not fixed there
- [ ] Forced colours and reduced motion checked by emulation: chosen cards keep a shape, nothing animates
- [ ] The page makes no request, writes nothing to storage, and its Content Security Policy directives are unchanged; the file size is reported
- [ ] Unit, browser and accessibility tests pass from disk, locally served, and on the public address after publication
- [ ] The share image and the README screenshot match the new look
- [ ] Before and after pictures at desktop and phone size are in the devlog
- [ ] Real use: every form and main flow done in a real browser, as a user would (not only through tests that call the code directly), with screenshots or transcripts in the devlog; what is handed to the user to use (a link, a command, a password) is tried exactly as it is written to them; if that cannot run here, the check is `not_run`, carried over and named in the summary.
- [ ] This mission is saved as `loops/006a-mission.md` and the report as `loops/006a-report.json`.
- [ ] The project documents listed in `LOOP.md` and their diagrams are updated wherever this loop changed what they describe.
- [ ] If the devlog standard is on: `devlog/loop-006a.html` tells this loop and is linked from `devlog/index.html`.

## Risks and unknowns
- An accent colour is a second meaning for colour: it must stay clearly apart from green, amber and red, and never sit on a risk label
- A bar fixed at the bottom covers part of every screen: on a laptop it must leave the first choices visible, and on a short screen it must give its place back
- Cards in a grid have unequal text lengths: rows must keep equal heights without clipping at any width
- Folding the catalog hides the sources one click further: the links on each card and in the navigation must still reach them
- A switch that is not remembered can surprise on reload; the default must stay the system's
- Chromium is the only engine tested here: Firefox and Safari stay unchecked
- Taste: the owner disliked the last pass after approving a mockup, so they see pictures of this one before being asked anything

## Honest reporting
The honest reporting rules in `LOOP.md` apply: a test is `passed` only if you ran it and saw it pass; anything not executed is `not_run`. Only the user accepts a loop.

## Report
Write `loops/006a-report.json` (format in `LOOP.md`), starting from these values, then give the user a short summary. Do not add a status or acceptance field.

```json
{
  "schemaVersion": "loop0.report/1",
  "projectId": "c-launcher",
  "loopId": "loop-006a"
}
```
