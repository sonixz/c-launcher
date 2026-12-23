# ADR 0008 · Design rules and responsive layout

- **Date:** 2026-12-22 · **Loop:** loop-006
- **Status:** the direction and “fully responsive” are confirmed by the owner, who saw a working mockup; the rules below are proposed. [ADR 0009](0009-interface.md) replaces four of them: colour for risk only, the layout by screen, the reasons at the top, and no theme switch

## Context

Version 0.3.0 was monospace and black and white throughout, with seven boxes of equal weight. Measured on 2026-12-22: the form was 2,151 px tall on a 1440 px screen, the risk levels looked alike, and the command, which is the product, looked like every other box. The answers to the headline's question sat under the whole form.

The Loop 001 mission asked for a look that is “simple, effective, compact, terminal-inspired and monochrome”. The owner then asked how to improve the design, saw a mockup that uses colour, and approved it.

## Decision

- **Colour means risk, and nothing else.** Green, amber and red for low risk, caution and high risk. The word is always written next to the colour. There is no brand colour, and no green tick on a guardrail: the summary above the command states the choices, it does not rate them.
- **System fonts only.** Sans-serif for running text, monospace for commands, rules and code. Nothing to download.
- **The command is the centre.** A dark block in both themes, one large copy button, and on it the two choices that only change how the command is written: the terminal and the method.
- **Three steps:** the mode, what should never happen, this session.
- **The reasons to skip permissions open the page.** One click picks the mode that answers the reason. The cards that held them lower in the page are gone.
- **One layout rule per kind of screen.** At least 60rem wide: two columns, the command beside the choices. Narrower: one column and a short bar at the bottom, which opens on demand. Narrower and less than 30rem tall, such as a phone on its side or a page zoomed far in: the command takes its place after the form.
- **Light or dark follows the system.** No switch.
- **State never relies on colour alone:** chosen rows keep an outline when colours are forced, and nothing animates when motion is reduced.

## Alternatives

- **Stay monochrome:** true to the first brief, but risk levels stay hard to tell apart at a glance.
- **A brand colour for buttons and links:** more lively, but a second meaning for colour weakens the first, and an independent project should not look like a vendor's page.
- **A web font:** more character, but it needs a request or weighs on the single file.
- **A wizard, one step per screen:** less to read at once, but the command and its notes must stay in view while choosing.
- **A light and dark switch:** it would need storage to be remembered, and the page stores nothing.

## Consequences

The page is no longer monochrome; VISION.md still says so and only the owner changes it. A nicer look can read as safer, so the notes and the limits section stay next to the command. The terminal and method choices sit outside the `form` element and are tied to it with the `form` attribute. Widths differ between systems, since the fonts are theirs: a browser test checks every size from 320 to 2560 px for anything that sticks out. Only Chromium is tested.
