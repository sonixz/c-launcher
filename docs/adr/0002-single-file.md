# ADR 0002 · One self-contained file, committed

- **Date:** 2026-12-22 · **Loop:** loop-001
- **Status:** proposed (the standalone offline file itself is confirmed by the owner)

## Context

People must be able to open the page from disk, offline, without building it. The same file must suit GitHub Pages later.

## Decision

- `npm run build` inlines everything into `dist/c-launcher.html`, and that file is committed.
- A Content Security Policy starts from `default-src 'none'` and allows the script and the style by hash.
- The build has no date or random part, so CI can compare it with the source.

## Alternatives

- **GitHub release files:** cleaner history, but nothing to open in a fresh clone.
- **Separate script and style files:** module scripts do not load from `file://` in Chromium.

## Consequences

Each source change also changes the built file, and forgetting to rebuild fails CI. Any future network call would need a visible change to the policy.
