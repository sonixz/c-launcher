# CLAUDE.md

Way of working: [LOOP.md](LOOP.md). Read it first.

C-Launcher is one static HTML file that builds Claude Code launch commands. No backend, no runtime dependency.

## Commands

- Install: `npm ci`, then `npx playwright install chromium`
- Run: `npm run dev` (http://127.0.0.1:4173/)
- Build: `npm run build`, writes `dist/c-launcher.html`, which is committed
- Lint, types, format: `npm run lint`, `npm run typecheck`, `npm run format`
- Test: `npm test` (unit), `npm run test:e2e` (browser), `npm run check` (all)

## Conventions

- `src/catalog.ts`, `src/rules.ts`, `src/shell.ts` and `src/generate.ts` stay pure: no DOM. Only `src/main.ts` touches the page.
- Every option needs an official source and a check date. Never write a flag from memory.
- Every free-text value goes through `argProblem` and `quoteArg` or `quotePath`.
- A deny rule or setting that Claude Code would ignore is refused, with what to write. Every guardrail says what it leaves open.
- Never preselect a risky mode. Never say or imply that settings isolate anything.
- Colour means risk only, and the word is always written with it. System fonts only: sans-serif for text, monospace for code.
- The page must hold from 320 px wide up, in light, dark and forced colours: a browser test sweeps the sizes.
- The terminal and method choices sit on the command block, outside the form: they carry `form="configure"`.
- No request, storage or inline handler: the Content Security Policy blocks them and the tests check it.
- Build DOM nodes with `el()`, never `innerHTML`.
- A push to `main` publishes the page once CI passes: https://sonixz.github.io/c-launcher/
- `docs/guide.md` and `src/swaps.ts` suggest the same commands; a test checks it.
- Conventional Commits. Public files hold no secret and no private context.
- On a Windows disk under WSL (`/mnt/c`), `npm ci` is slow. A clone on the Linux disk is much faster.
