# ADR 0006 · Publish on GitHub Pages from CI

- **Date:** 2026-12-22 · **Loop:** loop-001a
- **Status:** confirmed by the owner for GitHub Pages (“active ça. Let's go.”); the way it is done is proposed

## Context

Cloning a repository to open one page was too heavy for users. The page is already a single static file that makes no request.

## Decision

- CI publishes `dist/c-launcher.html`, as committed, as the home page of https://sonixz.github.io/c-launcher/.
- Publication waits for every check and the secret scan, and only happens from `main`.
- The share image sits next to the page. The page itself never loads it.

## Alternatives

- **Pages from a branch, without CI:** simpler, but a failing check would not stop it.
- **Another host:** one more account, for nothing this page needs.

## Consequences

Each push to `main` that passes is public within minutes. GitHub sees visits; the page says so. GitHub Pages does not let us set response headers, so the security policy stays inside the page.
