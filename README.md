<p align="center">
  <a href="https://sonixz.github.io/c-launcher/">
    <img src="assets/social.png" width="720" alt="A free command builder for Claude Code. Still starting Claude with --dangerously-skip-permissions? The flag is crossed out. Below, the command claude --permission-mode auto and a Copy command button.">
  </a>
</p>

<h3 align="center">Still starting Claude with <code>--dangerously-skip-permissions</code>?</h3>

<p align="center">
  <strong><a href="https://sonixz.github.io/c-launcher/">Open C-Launcher</a></strong> ·
  <a href="docs/guide.md">Read the guide</a>
</p>

C-Launcher is a free command builder for [Claude Code](https://code.claude.com/docs/en/overview). Three steps: pick how much Claude may do alone, tick what should never happen, copy the command. Nothing to install, no account, and the page never runs anything.

## Why it exists

Permission prompts interrupt, and one flag turns them all off. It also turns off most safety checks, to remove one annoyance.

Most of the time a smaller step is enough: a mode that asks less, a few rules for what must never happen, a sandbox for shell commands. Finding that step takes time. The same choice can be a flag or a settings key, some modes are ignored in a project's settings file, and a rule can look right and never match.

C-Launcher puts those choices on one page. Each one says what it allows and what it leaves open, links to its official page, and ends in a command you can read before you run it.

## The short version

| Why you skip permissions            | Launch with this instead               |
| ----------------------------------- | -------------------------------------- |
| “It asks me too often.”             | `claude --permission-mode auto`        |
| “Let it edit. I'll read the diff.”  | `claude --permission-mode acceptEdits` |
| “I don't know this codebase yet.”   | `claude --permission-mode plan`        |
| “It runs in CI. Nobody can answer.” | `claude --permission-mode dontAsk`     |
| “I really want no prompts at all.”  | Bypass, but in a container or a VM     |

Each one keeps a different guardrail. The [guide](docs/guide.md) says which, and where it stops.

![C-Launcher, one centred column: step 1 of 3 with six mode cards, Auto chosen and marked caution, and the command with one deny rule docked at the bottom of the window with its Copy button](devlog/img/loop-006a-desktop.png)

## Who it is for

- **You use the flag today.** Find your reason on a card in step 1 and see the smaller step that answers it.
- **You are new to Claude Code.** Start with a command that asks before it changes anything, and know what it allows.
- **You use it every day.** Get the exact flag, quoted for your terminal, without opening the docs again.
- **You set it up for others.** Share a command you can explain, with a source for each choice.

The page builds a command and stops there: you run it yourself, in your terminal.

## What you get

- **A command that says what it does.** The permission mode is always written: since 2.1.283, a bare `claude` starts in auto mode.
- **The warning before the copy.** What the mode allows, what it does not stop, and a link to the official page for each mode.
- **Three steps on one page.** How much Claude does alone, what should never happen, copy. Each choice is made in one place, and what you can click looks like it.
- **Risk you can see.** Each mode says low risk, caution or high risk, in colour and in words.
- **Deny rules in one click:** keep Claude away from `.env` files and credentials, or from `git push`, `rm` and the web. Write your own too: a rule Claude Code would ignore is refused, with the right one to write.
- **A folder limit in one click.** Claude's file tools write, or read and write, only in the folder you launch from and in the ones you add. It holds in every mode, Bypass included, and you type no path for the launch folder.
- **A launch folder and a picture of the scope.** Paste the folder you start Claude in, and the command goes there first. A small tree shows where Claude's file tools may read and write. It is drawn from your choices: the page never looks at your disk.
- **The Bash sandbox**, with strict choices already made. If it cannot run, Claude Code refuses to start instead of going without.
- **The matching settings JSON**, if you prefer a file.
- **Quoting that holds** in bash, zsh and PowerShell, tested in the real shells.
- **Any screen.** From a small phone to a wide monitor, the command and its copy button stay at the bottom of the window while you choose.
- **Light or dark.** The page follows your system, and a button switches it for the visit.
- **Your choices stay with you.** The page makes no request and stores nothing. GitHub hosts it and sees visits, like any host.

**Guardrails are not walls.** A mode decides when Claude asks. A deny rule stops the command as Claude writes it, not every way around. A folder limit holds Claude's file tools, not shell commands. The sandbox covers shell commands only. For real isolation, use a container or a VM. See [SECURITY.md](SECURITY.md).

It covers permission mode, deny rules, a folder limit, the Bash sandbox, model and Remote Control today. [What comes next](BACKLOG.md).

**Offline?** The whole thing is one file: [download it](dist/c-launcher.html) (“Download raw file”) and open it in your browser.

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

[Vision](VISION.md) · [Product](PRODUCT.md) · [Architecture](ARCHITECTURE.md) · [Infrastructure](INFRASTRUCTURE.md) · [Decisions](DECISIONS.md) · [Status](STATUS.md) · [Backlog](BACKLOG.md) · [Contributing](CONTRIBUTING.md) · [Changelog](CHANGELOG.md) · [Devlog](devlog/)

Independent project, not affiliated with Anthropic. [MIT](LICENSE).
