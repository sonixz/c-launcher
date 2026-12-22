# C-Launcher

Build a [Claude Code](https://code.claude.com/docs/en/overview) launch command in your browser, with the matching settings JSON. One HTML file, no account, no network.

![C-Launcher: settings on the left, the command and its JSON on the right](devlog/img/loop-001-desktop.png)

## Use it

1. Get [`dist/c-launcher.html`](dist/c-launcher.html): clone this repository, or use GitHub's “Download raw file” button.
2. Open the file in your browser. It works from disk and offline.
3. Pick a permission mode, read the command, copy it into your own terminal.

The page never runs anything. It covers permission mode, model and Remote Control, for bash, zsh and PowerShell, as flags, a settings file or inline JSON.

**A settings file is not a sandbox.** Permission modes decide when Claude asks, not what a command can reach. See [SECURITY.md](SECURITY.md).

## Work on it

You need Node.js 22 or later (20.19 works, with install warnings) and git.

```bash
git clone https://github.com/sonixz/c-launcher.git
cd c-launcher
npm ci
npx playwright install chromium   # once, for the browser tests
npm run build                     # writes dist/c-launcher.html
npm run check                     # everything CI runs, except the secret scan
```

| Command            | What it does                                                   |
| ------------------ | -------------------------------------------------------------- |
| `npm run dev`      | Serves the page on http://127.0.0.1:4173/ and rebuilds on save |
| `npm test`         | Unit tests, including quoting through the shells you have      |
| `npm run test:e2e` | Browser tests, on the file itself and on a local server        |
| `npm run lint`     | ESLint, zero warnings                                          |
| `npm run format`   | Prettier                                                       |

On Linux, if Chromium misses system libraries, run `npx playwright install --with-deps chromium`.

## Read more

[Vision](VISION.md) · [Product](PRODUCT.md) · [Architecture](ARCHITECTURE.md) · [Infrastructure](INFRASTRUCTURE.md) · [Decisions](DECISIONS.md) · [Status](STATUS.md) · [Backlog](BACKLOG.md) · [Contributing](CONTRIBUTING.md) · [Changelog](CHANGELOG.md)

Independent project, not affiliated with Anthropic. [MIT](LICENSE).
