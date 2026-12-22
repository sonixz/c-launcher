# INFRASTRUCTURE · C-Launcher

> How the system is built, delivered and run. Last reviewed: 2026-12-22 · Loop: loop-001

There is no server and nothing is deployed. The product is a file in the repository.

## Environments

| Environment  | Where                | Purpose                | URL                                |
| ------------ | -------------------- | ---------------------- | ---------------------------------- |
| File         | The user's computer  | Use                    | The file itself                    |
| Local server | Developer's computer | Development, tests     | http://127.0.0.1:4173/, local only |
| CI           | GitHub-hosted runner | Checks                 | None                               |
| GitHub Pages | Planned, not set up  | Use without a download | None                               |

## Delivery

```mermaid
---
title: Delivery — C-Launcher
---
flowchart LR
  dev["Developer<br/>npm run build + check"] -->|"git push"| repo[("GitHub repository<br/>with dist/c-launcher.html")]
  repo --> ci["GitHub Actions<br/>npm run check, secret scan"]
  repo -->|"clone or download"| user(["User opens the file"])
  repo -.->|"planned, later loop"| pages["GitHub Pages"]
```

_Scope: from a commit to a user. Last reviewed: 2026-12-22._ CI runs the same `npm run check` as a developer, plus a secret scan. It also rebuilds the page and refuses a committed file that differs. CI does not block a push to `main`: that needs a branch rule, which is a repository setting for the owner. The dotted line does not exist yet.

## Secrets

None, in the product or in CI. `.env.example` lists the two optional local variables, neither of them secret. CI uses GitHub's own token, read-only.

## Operations

- **Deploy:** not applicable yet. A later loop will publish the same file.
- **Roll back:** `git revert` the commit; the previous file comes back with it.
- **Logs and health:** none for the page, by design. CI results are in the repository's Actions tab.
- **Backups:** git.
- **Costs:** none expected; standard GitHub-hosted runners are free for public repositories (from memory, not verified).
