# Changelog

Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Versions: [SemVer](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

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
