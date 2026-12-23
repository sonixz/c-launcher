# Security

## What the page can do

- It runs no command and makes no request of its own. Online, GitHub Pages serves it and sees visits, like any host. Its Content Security Policy starts from `default-src 'none'` and allows only its own script and style, by hash. The browser tests fail on any request.
- It stores nothing: no cookie, no local storage.
- It never reads your disk: no file or folder picker. The folders it shows are the ones you typed.
- Links to the official docs and to GitHub open only when you click them.

## What a generated command can do

- **It is as strong as the mode you pick.** Bypass permissions gives no command until you confirm you will use a container or VM. No risky mode is preselected.
- **It is not isolation.** A permission mode decides when Claude asks. A deny rule matches what Claude writes, not every way to do the same thing. [Bash sandboxing](https://code.claude.com/docs/en/sandboxing) limits shell commands only, and Anthropic's docs say it is not a security boundary. They point to a container or VM.
- **Typed values are quoted for your shell.** Tests pass hostile values through bash, zsh, dash and PowerShell. Values that cannot be passed safely are refused.
- **Read the command before you run it.** Don't type secrets in the page: a command ends up in your shell history.

## Limits we know

- PowerShell can pass some characters wrongly to `.cmd` programs, so they are refused there, and inline JSON is not offered.
- cmd.exe and fish are not supported. Don't paste the commands there.

## Report a problem

Open an issue for anything that is not sensitive. A private reporting channel is not set up yet: it is a repository setting for the owner to turn on (see [BACKLOG.md](BACKLOG.md)).
