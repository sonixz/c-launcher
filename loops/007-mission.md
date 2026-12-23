# Loop 007 — Folder limit: keep Claude's file tools in the folders you choose · C-Launcher

> Mission rendered by loop0 · 2026-12-23 · save as `loops/007-mission.md` before building
> Project: `c-launcher` · Loop: `loop-007` · Repository: existing — inspect before changing · Size: medium

## Objective
Add a folder limit to the page: in one click, a visitor says whether Claude's file tools may work anywhere, write only in the folder they launch from, or read and write only there, and may name other folders to keep open. The page writes the official settings for it in the command and in the JSON, says what the limit leaves open, and keeps every command that existed before unchanged.

## Context
- Version 0.5.0 is online (Loop 006a): one centred column, three steps, the command docked at the bottom. On 2026-12-23 the owner said of it: J'adore la dernière version, on continue ça.
- Claude Code has two settings made for this, read in the official settings reference on 2026-12-23: permissions.blockWritesOutsideWorkingDirectories (Write, Edit and NotebookEdit refuse paths outside the working directories in every mode, Bypass included; needs 2.1.314) and permissions.blockReadsOutsideWorkingDirectories (Read, Grep, Glob and LSP refuse reads outside them; needs 2.1.257).
- The working directories are the folder Claude Code is started in, plus the folders added with --add-dir, /add-dir or permissions.additionalDirectories. The reference says no allow rule lets the file tools through either block, and that an allow rule cannot carve an exception out of a deny rule: deny everything plus allow my folder does not work.
- Tried on 2026-12-23 with Claude Code 2.1.357 in a scratch folder, before this loop: without the keys a read of /etc/hostname and a write under /var/tmp both worked; with the keys both were refused and the refusal named the key; with --add-dir, and with additionalDirectories in a file passed to --settings, the added folder stayed writable and a third folder was refused.
- The keys cover Claude's file tools. The reference says they do not limit shell commands, MCP tools or the programs hooks run. With the sandbox on, the read block also closes the home folder and the mounted drives to sandboxed commands.
- The two keys have no flag. The page already carries settings without a flag as inline JSON after --settings, and it already refuses inline JSON in PowerShell.
- bubblewrap and socat are not installed on this machine, so a sandboxed command cannot run here: Claude Code refuses to start, as the page asks it to.

## Request (user’s words)
> Puis tu sais, je me demande si on pourrait avoir dans nos JSON une gestion des paths locales. Qu'est-ce que je veux dire? C'est, tu sais, on est capable de faire un JSON, un settings JSON avec Claude pour lui dire, tu peux lire ce répertoire-là, mais tu denies tout le reste, tu sais. Ou tu peux lire et écrire dans ce répertoire-là, et tu peux lire dans tout le reste, mais tu denies le write, tu comprends? […] Mais tu sais, si on voulait ajouter, mettons, un custom path, est-ce que ça serait faisable, mettons? Tu sais, on veut lire et écrire dans celui-là, on veut lire tout le reste, mais il y en a un autre qu'on voudrait lire et écrire. […] Oh, ouais, parfait. Lance-moi ce loop-là dans le dépôt de C-Launcher. Intègre-moi cette feature-là dans notre page. J'adore la dernière version. Fait qu'écoute, on continue ça. Intègre la gestion des chemins avec les permissions et tout ça. Ça va vraiment enrichir notre projet.

## The promise — mandatory
The product's promise makes these mandatory. They are in scope even if the loop is small.

- No request, no storage, the same Content Security Policy. The page never reads the disk: the main folder needs no path, and other folders are typed by the visitor
- The limit never looks like isolation: each choice says what it leaves open, next to the command, before the copy
- No limit is the default, and with it every choice gives exactly the same command and JSON as version 0.5.0
- Every option written has an official source and a check date. A path that Claude Code would refuse, or that would empty the limit, is refused with what to write
- Every typed path goes through argProblem and quotePath before it reaches the command
- WCAG 2.2 AA in light, dark and forced colours, from 320 px wide

## Decisions
### Confirmed by the user — requirements
- **The feature:** Add the management of folders to the page and its JSON: read and write here and read elsewhere, or everything else refused, plus one more folder to read and write — The owner's words and go on 2026-12-23.
- **The interface:** Keep the 0.5.0 interface and build on it — The owner on 2026-12-23: J'adore la dernière version, on continue ça. Said of the page as a whole, not of each rule of ADR 0009.

### Proposed — recommendations, not confirmed; you may revisit them with a stated reason
- **Mechanism:** The two official keys, not deny and allow rules on paths — The docs say an allow rule cannot carve an exception out of a deny rule and that no allow rule passes the block. The keys also hold in Bypass.
- **Choices:** Three cards in step 2, one chosen at a time: anywhere (default), write only here, read and write only here — The owner's two cases map to the last two. A default without limit keeps every existing command unchanged.
- **Other folders:** One path per line; written as --add-dir when the command carries flags, and as permissions.additionalDirectories when it loads JSON — Both count as working directories in the run of 2026-12-23. The owner asked for it in the JSON.
- **Refused paths:** Refuse the disk root, the home folder itself, patterns with wildcards and network shares, each with what to write — The first two empty the limit; Claude Code checks that each path is a real folder and refuses most network paths.
- **PowerShell:** With a folder limit, PowerShell needs the settings file: the page says so and points to the choice — The keys have no flag and inline JSON is not reliable in Windows PowerShell, which the page already refuses.
- **Version:** 0.6.0 — A new capability, no breaking change.

### Assumed — revisit if the environment says otherwise
- **Loop id:** 007 — The next free number. 002, 004 and 005 stay with the roadmap.
- **Publication:** Publish on the public page through the existing CI once every check passes — The owner asked for the feature in our page, and the page is the public one.
- **Catalog date:** Re-check every catalog entry against today's docs and Claude Code 2.1.357, then move the check date — New entries are checked today; one date on the page is clearer than two.

### Deferred — do not build now
- **Allow and ask rules:** No editor for allow and ask rules in this loop — The owner agreed to the small version first.
- **Sandbox paths:** No fields for sandbox.filesystem paths (allowWrite, denyRead, allowRead) — The sandbox cannot run on this machine, so nothing about them could be tried.
- **Read-only folder:** No choice for reading without writing inside the launch folder — Plan mode and deny rules already cover it; the owner's first case is read as nothing outside the folder.
- **VISION.md:** Not edited — Only the owner changes it.

## Carried over — not finished
These items were not completed according to the previous report. They are not done.

- Owner: explicit acceptance of loops 001a, 003, 006 and 006a
- Owner: copyright holder's name in LICENSE
- Owner: confirm or change the proposed decisions, ADR 0007 and ADR 0008 included
- Owner: say whether monochrome in VISION.md changes
- Owner, repository settings: private vulnerability reporting, and CI required before merging
- Owner: pull request 1 from Dependabot
- Whether the theme should be remembered: it would need storage
- Usability test with a real person, starting from the public link
- Firefox, Safari, a real phone and tablet, Windows high-contrast mode, real browser zoom at 200%
- Sandbox on macOS; deny rules with Claude Code on Windows and in Bypass mode; a real session with Remote Control on
- The share preview on a real network
- On a 320 px phone the first mode card starts under the docked command
- Second Brain: nothing of Loops 006 and 006a is recorded, the server did not connect

## Scope
- Generator: a folder choice with three values and a list of other folders; the two keys in the settings JSON; --settings with inline JSON when the command carries flags; --add-dir or additionalDirectories for the other folders
- Checks on typed folders: one real path per line, quoted for bash, zsh and PowerShell, with a clear refusal for the root, the home folder, a pattern, a network share and anything argProblem refuses
- Notes that say what the limit leaves open: shell commands without the sandbox, MCP tools and hooks; more questions for shell commands when reads are limited; what sandboxed commands lose and keep; where added folders count
- Catalog entries for the two keys and for added folders, with official sources, minimum versions and today's date; the whole catalog re-checked against Claude Code 2.1.357
- Step 2 of the page: three cards for the limit and, once a limit is chosen, the field for other folders; the summary above the command names the limit
- The Limits section, the guide and the README say what the folder limit does and does not do
- Unit tests for the generator and the path checks, in the real shells; browser tests for the new cards at every size, with axe
- Real runs with Claude Code of commands copied from the built page, for each limit and with one other folder, Bypass included
- Documents, a decision record, the devlog with pictures, version 0.6.0, and publication through the existing CI

## Out of scope
- An editor for allow and ask rules, and MCP configuration files
- Fields for sandbox.filesystem paths
- The --restricted flag, which is made for evaluation harnesses
- A folder picker or any reading of the visitor's disk
- Remembering choices, profiles, import and export (Loop 004)
- Other new flags (Loop 002)
- Repository settings, and editing VISION.md

## Loop contract
Follow the loop described in `LOOP.md` at the repository root: **Mission** → **Discover** → **Plan** → **Build** → **Validate** → **Document** → **Report**. If `LOOP.md` is missing, say so in your report and follow these steps anyway.

For this loop:
- **Discover:** Read the reference entries of both keys, of additionalDirectories and of --add-dir in full, and note every behaviour that a visitor would not expect Try what Claude Code does with a folder that does not exist, with a path starting with a tilde in the JSON, and with a relative path
- **Plan:** Write the wording of the three cards and of each note before the markup, and check each sentence against a line of the docs
- **Validate:** Copy each command from the built page with the browser, then run it in Claude Code in a scratch folder, Bypass included, and keep the transcripts Look at step 2 in pictures at phone, tablet and laptop sizes, light and dark, before sending one to the owner
- **Document:** Record the choice of mechanism and of the three cards as ADR 0010 Mark in ADR 0009 what the owner said of the interface on 2026-12-23

## Acceptance criteria
- [ ] Experience: One click on a card sets the limit: the card takes the accent and the command at the bottom changes in view
- [ ] Experience: The visitor types no path for the folder they launch from: the page says that here means that folder
- [ ] Experience: The field for other folders appears only once a limit is chosen, right under the three cards
- [ ] Experience: On a 390 by 844 phone the three cards stack, nothing sticks out, and the command stays docked
- [ ] Experience: Step 2 stays easy to scan: the limit is one row of three cards on a laptop, not a new block of prose
- [ ] Experience: Before copying, the visitor can read in plain words what the limit does not stop
- [ ] Each of the three choices gives the documented JSON, and with flags a command whose --settings JSON parses back to exactly the keys chosen; shown by unit tests for flags, file and inline
- [ ] With no limit chosen, the 0.5.0 page and the new page give the same command and JSON for the same 300 seeded series of choices
- [ ] Other folders: written as --add-dir before the permission mode with flags, and as permissions.additionalDirectories with a file or inline JSON; never written when no limit is chosen
- [ ] A typed folder is refused with what to write when it is the disk root, the home folder, a pattern, a network share, starts with a dash or holds a character the terminal would misread; shown by unit tests
- [ ] Paths with a space, a quote and a dollar sign reach a real program unchanged from bash, zsh and PowerShell
- [ ] The generated JSON validates against the official settings schema, as the existing test does for the other keys
- [ ] Real runs with Claude Code 2.1.357, commands copied from the built page: write only here refuses a write outside and lets a read through; read and write only here refuses both; one other folder stays writable; the same in Bypass mode
- [ ] A visitor whose version is older than 2.1.314, or 2.1.257 for reads, gets a note that names the version needed
- [ ] With a limit and PowerShell and flags, no command is given and the page points to the settings file
- [ ] The notes name what the limit leaves open in each case: without the sandbox, with it, and with other folders
- [ ] No accessibility violation found by axe with the new cards and field open, in light and dark, at desktop, tablet and phone widths; the cards work with the keyboard alone
- [ ] The size sweep still passes from 320 px to 2560 px, light and dark: no sideways scrolling, nothing sticking out, no target under 24 px; the pictures of step 2 are looked at
- [ ] The page makes no request, writes nothing to storage, and its Content Security Policy directives are unchanged; the file size is reported
- [ ] Every catalog entry is re-checked against the docs of 2026-12-23 and claude --help of 2.1.357, and the report says how
- [ ] Unit, browser and accessibility tests pass from disk, locally served, and on the public address after publication; the public file is the repository's file byte for byte
- [ ] The owner receives a picture of the built step 2 before the report
- [ ] Real use: every form and main flow done in a real browser, as a user would (not only through tests that call the code directly), with screenshots or transcripts in the devlog; what is handed to the user to use (a link, a command, a password) is tried exactly as it is written to them; if that cannot run here, the check is `not_run`, carried over and named in the summary.
- [ ] This mission is saved as `loops/007-mission.md` and the report as `loops/007-report.json`.
- [ ] The project documents listed in `LOOP.md` and their diagrams are updated wherever this loop changed what they describe.
- [ ] If the devlog standard is on: `devlog/loop-007.html` tells this loop and is linked from `devlog/index.html`.

## Risks and unknowns
- The docs name user and managed settings as the places where added folders count for the block; a file passed to --settings worked on 2.1.357 but is not spelled out, so the note must say where it was tried
- Limiting reads brings more questions for shell commands, even in Bypass: a visitor who wanted no prompts must read it before copying
- The sandbox cannot run on this machine: what the limit does to sandboxed commands comes from the docs only
- Windows paths are quoted and tested in PowerShell, but no session of Claude Code on native Windows can be run here
- Step 2 gets one more row: it must stay as clean as the page the owner just approved
- A folder limit can be read as a jail: the wording must keep saying file tools, and name the shell
- Chromium is the only engine tested here

## Honest reporting
The honest reporting rules in `LOOP.md` apply: a test is `passed` only if you ran it and saw it pass; anything not executed is `not_run`. Only the user accepts a loop.

## Report
Write `loops/007-report.json` (format in `LOOP.md`), starting from these values, then give the user a short summary. Do not add a status or acceptance field.

```json
{
  "schemaVersion": "loop0.report/1",
  "projectId": "c-launcher",
  "loopId": "loop-007"
}
```
