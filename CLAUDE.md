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
- The folder limit is the two official keys, never a deny rule plus an allow rule on paths: an allow rule cannot carve an exception out of a deny. It is said to hold “Claude's file tools”, not Claude. The launch folder is optional: typed, it goes through `launchProblem` and becomes a move at the start of the command, never a key in the JSON. Other folders go through `folderProblem` and `quotePath`.
- The page never reads the disk: no folder picker, no file input. The scope tree (`src/scope.ts`, pure) is drawn from the choices. “Open” and “refused” are not risk levels and take no risk colour.
- Green, amber and red mean risk only, and the word is always written with them. One accent colour marks what can be clicked and what is chosen, never a risk label. System fonts only: sans-serif for text, monospace for code.
- One centred column. Each choice is made in one place: a reason to skip permissions lives on its mode card, not on a second control.
- The page must hold from 320 px wide up, in light, dark and forced colours: a browser test sweeps the sizes.
- The command panel floats at the bottom of the window until step 3: `main.ts` reads the scroll position and sets `data-stuck`. The terminal choice sits on the panel and the method under it, outside the form: they carry `form="configure"`.
- The theme button sets `data-theme` for the visit. Nothing is stored.
- No request, storage or inline handler: the Content Security Policy blocks them and the tests check it.
- Build DOM nodes with `el()`, never `innerHTML`.
- A push to `main` publishes the page once CI passes: https://sonixz.github.io/c-launcher/
- `docs/guide.md` and `src/swaps.ts` suggest the same commands; a test checks it.
- Conventional Commits. Public files hold no secret and no private context.
- On a Windows disk under WSL (`/mnt/c`), `npm ci` is slow. A clone on the Linux disk is much faster.
