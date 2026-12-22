# Contributing

Work happens in loops, described in [LOOP.md](LOOP.md). Setup and commands are in the [README](README.md).

1. Branch from `main`: `feat/short-name` or `fix/short-name`.
2. Make the change with its tests. Run `npm run build`, then `npm run check`.
3. Commit `dist/c-launcher.html` with the source. CI refuses a file that does not match.
4. Open a pull request. The owner reviews and merges.

## Commits

[Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/): `type: summary`, with `feat`, `fix`, `docs`, `test`, `build`, `ci`, `refactor` or `chore`. Add `!` for a breaking change.

## Adding a Claude Code option

Add it to `src/catalog.ts`. It needs:

- an official page under `code.claude.com/docs` that you opened, and the date you did;
- a minimum version only if an official page states one, otherwise a note saying what is known;
- its risk and its limits, in plain words.

Then try the generated command with a real Claude Code, and say in the pull request which version you used.
