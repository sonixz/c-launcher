# Loop 007a — Launch folder and a view of the scope · C-Launcher

> Mission rendered by loop0 · 2026-12-23 · save as `loops/007a-mission.md` before building
> Project: `c-launcher` · Loop: `loop-007a` · Repository: existing — inspect before changing · Size: small

## Objective
Let the visitor name the folder Claude starts in, so that the command goes there first and says its own scope, and show that scope as a small tree: the launch folder, the folders added, the files that ready-made deny rules close, and everywhere else, each with what the file tools may read and write. The page still never reads the disk.

## Context
- Version 0.6.0 is online (Loop 007) with the folder limit. Here means the folder the command is run in, and nothing in the command says which one that is.
- The owner asked for a folder picker to get full paths. Checked in Chromium on 2026-12-23: a picker gives a page the folder's name and access to its content, never its full path. The owner agreed to a typed launch folder instead.
- Found while answering: Copy as path in Windows Explorer puts the path between double quotes, and the page keeps them, so Claude Code would not find the folder and would say nothing.
- The owner's wish to see the permissions as a tree is read as a view of the scope built from what the visitor chose and typed, not a listing of real files.

## Request (user’s words)
> Est-ce que ça serait intéressant de faire un Open Local Folder juste pour aller sélectionner les chemins complets? Qu'est-ce que t'en penses? C'est juste pour s'assurer que, tu sais, d'où est-ce qu'on lance Claude, puis c'est quoi sa portée, autrement dit, là. […] Ouais, ajoute launch folder directement. Let's go. J'aimerais ça peut-être même visualiser les permissions, visualiser peut-être le tree, tu me suis?

## The promise — mandatory
The product's promise makes these mandatory. They are in scope even if the loop is small.

- The page never reads the disk: no folder picker, no file input. The tree shows only what the visitor chose or typed
- The view never looks like isolation: it says it is about Claude's file tools, and says in words what shell commands can still do
- Open and refused are not risk levels: they do not use green, amber or red
- With no launch folder typed, every choice gives exactly the same command and JSON as version 0.6.0
- Every typed path goes through the same refusals and quoting as the other folders, for the chosen terminal
- WCAG 2.2 AA in light, dark and forced colours, from 320 px wide; no request, no storage, the same Content Security Policy

## Decisions
### Confirmed by the user — requirements
- **Launch folder:** Add a typed launch folder to the page — The owner on 2026-12-23: Ouais, ajoute launch folder directement. Let's go.
- **A view of the permissions:** Show the permissions, perhaps as a tree — The owner's wish, said with peut-être: built as a small tree of the scope.
- **No folder picker:** No Open folder button — Explained to the owner, who chose the typed folder: a browser gives no full path, and the page promises not to read the disk.

### Proposed — recommendations, not confirmed; you may revisit them with a stated reason
- **How the launch folder is written:** A move to the folder at the start of the command, which stops if the folder does not exist; never in the JSON — The launch folder is where the command runs, not a setting of Claude Code.
- **Which paths:** A full path only, starting with a slash, a tilde and a slash, or a drive letter — A relative path would depend on where the terminal is, which is what the field removes.
- **What the tree shows:** The launch folder, the other folders, the files closed by the two ready-made file rules, and everywhere else, each with read and write as open or refused; one sentence for shell commands — It is what the page knows. Typed rules are counted, not drawn: their patterns cannot be placed in a tree safely.
- **Quotes:** Remove one pair of quotes around a pasted path, in both folder fields — Windows Explorer adds them.

### Assumed — revisit if the environment says otherwise
- **Version and loop id:** 0.7.0, loop 007a — A follow-up of the folder loop; a new capability.
- **Publication:** Publish through the existing CI once every check passes — The owner asked to add it to the page.

## Carried over — not finished
These items were not completed according to the previous report. They are not done.

- Owner: an explicit word on Loops 001a, 003, 006, 006a and 007
- Owner: the copyright holder's name in LICENSE; the proposed decisions; monochrome in VISION.md; repository settings; Dependabot pull request 1
- The folder limit with the sandbox on, and with Claude Code on native Windows
- Usability test with a real person; Firefox, Safari, a real phone; real zoom and high-contrast mode
- Second Brain: nothing of Loops 006, 006a and 007 is recorded, the server did not connect

## Scope
- A launch folder field in the folder part of step 2, always shown; the command starts with a move to it, in bash, zsh and PowerShell
- Refusals with what to write: a relative path, a pattern, a variable, a network share, and with a limit the disk root and the home folder
- Quotes around a pasted path removed, for the launch folder and the other folders
- A scope tree next to the folder fields, updated on each choice: open or refused for reading and writing, in words and marks, without risk colours
- One sentence under the tree for what shell commands can do, which depends on the sandbox
- Unit tests, browser tests at every size with axe, real runs in Claude Code of commands copied from the page, from another folder
- Documents, a decision record, devlog with pictures, version 0.7.0, publication

## Out of scope
- Reading the visitor's disk in any way
- Drawing typed deny rules in the tree, and allow or ask rules
- Sandbox folders, a folder that can be read but not changed
- The Reddit post, which comes after

## Loop contract
Follow the loop described in `LOOP.md` at the repository root: **Mission** → **Discover** → **Plan** → **Build** → **Validate** → **Document** → **Report**. If `LOOP.md` is missing, say so in your report and follow these steps anyway.

## Acceptance criteria
- [ ] Experience: A visitor who pastes a path sees the command start with a move to that folder, and the tree name it
- [ ] Experience: One look at the tree says where the file tools may read and write, and where they are refused, without reading the notes
- [ ] Experience: Clicking a folder card changes the tree at once
- [ ] Experience: A path pasted with quotes around it is accepted without them
- [ ] Experience: On a 390 px phone the tree stays readable: long paths wrap, nothing sticks out
- [ ] With a launch folder, the command starts with a move to it and Claude does not start when the folder is missing: tried in real bash, and in real Windows PowerShell with a stand-in for claude
- [ ] Real run with Claude Code 2.1.357: a command with a launch folder and a limit, copied from the page and pasted from another folder, starts Claude in the launch folder and refuses a write outside it
- [ ] With no launch folder, the 0.6.0 page and the new page give the same command and JSON for the same 300 seeded series of choices
- [ ] A relative path, a pattern, a variable and a network share are refused with what to write; with a limit, so are the root and the home folder; shown by unit tests
- [ ] A path between double or single quotes gives the same command and JSON as the same path without them
- [ ] The tree rows and their open or refused values match the choices for the three limits, with and without other folders and the two ready-made file rules; shown by unit tests on the pure function
- [ ] The sentence about shell commands matches the sandbox state and never says they are held when they are not
- [ ] No accessibility violation found by axe with the tree and the fields filled, in light and dark, at desktop, tablet and phone widths; the tree reads as a list with its values in words
- [ ] The size sweep passes from 320 px to 2560 px with a long launch folder typed; pictures of the tree looked at on laptop and phone, light and dark
- [ ] The built file holds no file picker, storage or network call, and its Content Security Policy directives are unchanged
- [ ] Unit, browser and accessibility tests pass from disk, locally served, and on the public address after publication; the public file is the repository's file byte for byte
- [ ] The owner receives a picture of the tree before the report
- [ ] Real use: every form and main flow done in a real browser, as a user would (not only through tests that call the code directly), with screenshots or transcripts in the devlog; what is handed to the user to use (a link, a command, a password) is tried exactly as it is written to them; if that cannot run here, the check is `not_run`, carried over and named in the summary.
- [ ] This mission is saved as `loops/007a-mission.md` and the report as `loops/007a-report.json`.
- [ ] The project documents listed in `LOOP.md` and their diagrams are updated wherever this loop changed what they describe.
- [ ] If the devlog standard is on: `devlog/loop-007a.html` tells this loop and is linked from `devlog/index.html`.

## Risks and unknowns
- A tree can be read as a listing of real files, or as a wall: its title and its sentence must say what it is
- PowerShell 5 has no and-then operator: the move must stop the line by another means, to be tried for real
- Step 2 grows again: the fields and the tree must share one block
- Open is not allowed: the mode still decides when Claude asks, and the tree must say so in one line

## Honest reporting
The honest reporting rules in `LOOP.md` apply: a test is `passed` only if you ran it and saw it pass; anything not executed is `not_run`. Only the user accepts a loop.

## Report
Write `loops/007a-report.json` (format in `LOOP.md`), starting from these values, then give the user a short summary. Do not add a status or acceptance field.

```json
{
  "schemaVersion": "loop0.report/1",
  "projectId": "c-launcher",
  "loopId": "loop-007a"
}
```
