# ADR 0001 · TypeScript without a framework

- **Date:** 2026-12-22 · **Loop:** loop-001
- **Status:** proposed (the mission lists the stack as assumed)

## Context

The page is one form and three results. It must open from disk, make no request, and stay easy to audit.

## Decision

- TypeScript, HTML and CSS, with no runtime dependency.
- esbuild bundles the script, unminified. Node's own runner runs the unit tests; Playwright and axe-core run the browser tests.
- ESLint in strict type-checked mode, and Prettier.
- TypeScript 6.0.3, not 7: typescript-eslint 8.77.0 supports versions below 6.1.

## Alternatives

- **React, Svelte or similar:** more to ship and update than this form needs.
- **Vite and Vitest:** fine tools, but the build is about 80 lines without them, and Vitest 5 needs Node 22.
- **Plain JavaScript:** loses the typed catalog, which catches a missing source or date.

## Consequences

Few dependencies, all for development. DOM code is by hand: revisit if the interface gets several screens.
