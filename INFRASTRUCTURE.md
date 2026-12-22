# INFRASTRUCTURE · C-Launcher

> How the system is built, delivered and run. Last reviewed: 2026-12-22 · Loop: loop-001a

One static file on GitHub Pages. There is no server of our own.

## Environments

| Environment  | Where                | Purpose                | URL                                  |
| ------------ | -------------------- | ---------------------- | ------------------------------------ |
| Public page  | GitHub Pages         | Use                    | https://sonixz.github.io/c-launcher/ |
| File         | The user's computer  | Use offline            | The file itself                      |
| Local server | Developer's computer | Development, tests     | http://127.0.0.1:4173/, local only   |
| CI           | GitHub-hosted runner | Checks and publication | None                                 |

## Deployment

```mermaid
---
title: Deployment — C-Launcher
---
flowchart LR
  dev["Developer<br/>npm run build + check"] -->|"git push"| repo[("GitHub repository<br/>with dist/c-launcher.html")]
  repo --> check["CI: npm run check"]
  repo --> secrets["CI: secret scan"]
  check -->|"passed"| publish["CI: publish<br/>main only"]
  secrets -->|"passed"| publish
  publish --> pages["GitHub Pages"]
  user(["User"]) -->|"HTTPS"| pages
  user -.->|"or downloads the file"| repo
```

_Scope: from a commit to a user. Last reviewed: 2026-12-22._ Every push to `main` runs both checks. The publish job waits for both, so a failing check leaves the previous page online. It publishes the committed file as it is, after CI has confirmed it matches the source. Pull requests are checked, never published. CI does not block a push to `main`: that needs a branch rule, which is a repository setting for the owner.

## Secrets

None, in the product or in CI. `.env.example` lists the optional local variables, none of them secret. CI uses GitHub's own token: read-only, except in the publish job, which may write to Pages and nothing else.

## Operations

- **Deploy:** push to `main`.
- **Check the public page:** `C_LAUNCHER_URL=https://sonixz.github.io/c-launcher/ npm run test:e2e` runs the browser tests on it.
- **Roll back:** `git revert` the commit and push. The previous page is published again.
- **Take offline:** the owner turns Pages off in the repository settings.
- **Logs and health:** the Actions tab. The page itself logs nothing, by design.
- **Backups:** git.
- **Costs:** none expected for a public repository (from memory, not verified).
