# ADR 0009 · One column, one accent, one place per choice

- **Date:** 2026-12-22 · **Loop:** loop-006a
- **Status:** the problems are the owner's words; the answers below were proposed. On 2026-12-23 the owner said of the built page “j'adore ça”, then “J'adore la dernière version […] on continue ça”: the result is confirmed as a whole. The rules were not gone through one by one
- **Replaces in part:** [ADR 0008](0008-design.md), for the colour rule, the layout by screen, the place of the reasons and the theme switch

## Context

Version 0.4.1 followed ADR 0008. The owner used it and said: “elle est pas tant intuitive. Je sais comme pas trop cliquer, c'est pas ligne, j'ai pas de gestion de contraste. Il y a du texte en bas.” They asked for a centred, clean page where people know where to click and what the page is for.

Looked at on 2026-12-22 at 1440 by 900: the opening was aligned left with the right half empty. The two columns had very different heights, so the right one was blank for about 3,000 px. Chips, rows, tabs and links shared one grey outline, since colour was kept for risk. The mode could be chosen in two places, the chips and the rows. The lower third was four sections of prose in half-width columns.

## Decision

- **One centred column on every screen**, 64rem wide at most. Choices sit in grids of three cards, two under 60rem, one under 40rem.
- **The command is docked at the bottom of the window while choosing**, on every screen, and takes its place in step 3 at the end. Docked, it shows two lines on a tall wide window and one on a small or low one, with a button for the rest. On a window under 30rem tall it never floats; under 50rem tall, the opening is shorter so that the first row of choices stays above it.
- **One accent colour, blue, marks what can be clicked and what is chosen:** links, the chosen card, ticked boxes, the copy button, the focus ring. Green, amber and red keep meaning risk, with the word written. The accent never sits on a risk label, and the Bypass card turns red, not blue, once chosen.
- **One place per choice.** The five reasons to skip permissions are written on the mode cards. A card holds the mode's name, its risk, the reason it answers and what it does, and the whole card is the target. The chips at the top are gone.
- **Three steps that end with the result:** how much Claude does alone, what should never happen, copy your command. Model, Remote Control and version are an optional block without a number.
- **The first lines say what the page is** (“A free command builder for Claude Code”) and what to do, above and below the question.
- **A header button switches light and dark for the visit.** The default is still the system's. Nothing is stored, so a reload goes back to it.
- **The lower part is a few blocks:** the limits as four cards with what each layer leaves open, why and for whom as short blocks, and the settings-file notes, the missing features and the catalog folded until asked for. A link to a folded section opens it.

## Alternatives

- **Keep two columns and centre them:** the heights still differ, so one side stays empty for most of the page.
- **Stay without an accent, with heavier black for what is chosen:** true to “colour means risk only”, but hover, links and chosen state still look alike, which is the owner's first complaint.
- **The command at the top, fixed:** the result before the choices reads backwards, and it takes the best part of a phone screen.
- **A wizard, one step per screen:** fewer things at once, but a choice can no longer be compared with the others or changed without going back.
- **Fold the limits too:** shorter, but what each guardrail leaves open is the product's honesty and stays in the open, next to the command.
- **Remember the theme:** it needs storage, and the page promises to store nothing.

## Consequences

Colour now has two meanings, kept apart by hue and by rule: blue for the interface, three colours for risk. A test and a measured contrast table guard them: text at 4.5 to 1 or more, the edges of controls and of the chosen state at 3 to 1 or more, in both themes. The docked panel covers up to a fifth of the window; controls that take the focus stop above it. `main.ts` reads the scroll position to dock the panel, which is a few lines of layout code in a page that had none. The catalog is one click further away, behind a fold that its navigation link opens. The theme button surprises on reload, since it forgets. [VISION.md](../../VISION.md) still says monochrome and only the owner changes it. Only Chromium is tested.
