# Changelog

Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Versions: [SemVer](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.7.0] - 2026-12-23

### Added

- A launch folder, optional: paste the folder you start Claude in and the command goes there first, with `cd … &&` in bash and zsh and `Set-Location … -ErrorAction Stop;` in PowerShell. Claude does not start when the folder is missing.
- A tree of the scope, beside the folder fields: the launch folder, the other folders, the files closed by the ready-made file rules, and everywhere else, each with reading and writing marked open or refused. It is drawn from your choices; the page does not look at your disk.
- A launch folder that depends on where the terminal is, such as a relative path, is refused with what to write.

### Fixed

- A path pasted with quotes around it, as “Copy as path” gives in Windows Explorer, kept its quotes, and Claude Code would not have found the folder. The quotes are now removed.

### Changed

- With no launch folder, the same choices give the same command and JSON as 0.6.0.

## [0.6.0] - 2026-12-23

### Added

- A folder limit, in step 2: “Anywhere”, “Write only here” or “Read and write only here”. Here is the folder you start Claude in, so there is no path to type. It holds Claude's file tools in every mode, Bypass included.
- Other folders to keep open, one path per line. They are written as `--add-dir` with flags and as `permissions.additionalDirectories` in the JSON.
- A typed folder is refused, with what to write, when it would empty the limit (the disk root, the home folder) or when Claude Code would not open it (a pattern, a variable, a network share).
- Notes that say what the limit leaves open: shell commands, MCP tools and hooks. A card for it in the Limits section, and a section in the guide.
- Three catalog entries, with their sources and minimum versions: 2.1.314 for writes, 2.1.257 for reads.

### Changed

- The catalog was checked again on 2026-12-23, with Claude Code 2.1.357.
- With no folder limit, the same choices give the same command and JSON as 0.5.0.

## [0.5.0] - 2026-12-22

### Changed

- The whole page is one centred column. The two columns, with the right one mostly empty, are gone.
- Three steps that end with the result: how much Claude does alone, what should never happen, copy your command. Model, Remote Control and version are an optional block.
- Each choice is made in one place. The five reasons to skip permissions are written on the mode cards, and the whole card is the target. The chips at the top are gone.
- One accent colour marks what can be clicked and what is chosen. Green, amber and red still mean risk, with the word written, and Bypass stays red once chosen.
- The command is docked at the bottom of the window on every screen while you choose, and takes its place, whole, in step 3. Docked, it shows two lines on a tall wide window and one on a small or low one, with a button for the rest. A low laptop window also gets a shorter opening, so the first row of choices stays above the command.
- The limits are four cards, each with what it leaves open. Why the page exists and who it is for are short blocks. Where the JSON can live, what this version lacks and the catalog are folded; a link to one of them opens it.
- Messages such as “Command copied.” appear at the top of the window.
- The same choices give the same command and JSON as 0.4.1.

### Added

- A line above the headline says what the page is: a free command builder for Claude Code.
- A header button switches light and dark for the visit. Nothing is stored.
- From the docked command, a link to the notes, or to the setting to fix when there is no command yet.

## [0.4.1] - 2026-12-22

### Added

- “Why this page exists” and “Who it is for”, on the page and in the README.

## [0.4.0] - 2026-12-22

### Changed

- A new look. Three numbered steps replace seven boxes of equal weight, running text is in a sans-serif font, and the command is a dark block with one large copy button.
- Risk is in colour, with the word always written: low risk, caution, high risk. Bypass turns red once chosen.
- The five reasons to skip permissions are at the top, one click each. The cards lower in the page are gone.
- The terminal and the way to apply the settings are chosen on the command itself.
- The matching JSON stays folded until the command needs the file.
- The same choices give the same command and JSON as 0.3.0.

### Added

- A summary of the choices above the command. The piece of the command a choice just changed lights up for a moment.
- A layout for every screen, from a 320 px phone to a wide monitor. On phones and tablets a short bar keeps the command and Copy in reach, and one tap opens the rest.
- Support for forced colours (Windows high contrast) and for reduced motion.
- Notes that are more than information start with “Caution” or “High risk”.

## [0.3.0] - 2026-12-22

### Added

- Deny rules: five ready-made sets, and your own, one per line. A rule Claude Code would ignore or misread is refused, with what to write instead.
- The Bash sandbox: required and strict by default, with allowed sites and an option for fewer prompts.
- Notes on what each guardrail leaves open, seven catalog entries, and both layers in the guide.

## [0.2.0] - 2026-12-22

### Added

- The page is online: https://sonixz.github.io/c-launcher/. CI publishes it when every check passes.
- “What to use instead”: a better mode for each reason to skip permissions, one click away.
- A guide to launching Claude Code with guardrails, in `docs/guide.md`.
- A link to the official docs next to each choice, an icon and a share preview.

### Changed

- The page and the README open on `--dangerously-skip-permissions` and what to use instead.

## [0.1.0] - 2026-12-22

### Added

- One offline HTML file that builds a Claude Code launch command and its matching settings JSON.
- Permission mode (Manual by default), model, and Remote Control for one session.
- Three ways to apply them: flags, a settings file, inline JSON. Quoting for bash, zsh and PowerShell.
- A confirmation before Bypass permissions gives a command.
- A catalog of 12 options with official sources, limits, risk and version notes, and a version check.
- Unit tests through real shells, browser and accessibility tests, CI and a secret scan.
