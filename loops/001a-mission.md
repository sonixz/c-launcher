# Loop 001a — Online on GitHub Pages, with a sharper message · C-Launcher

> Mission rendered by loop0 · 2026-12-22 · save as `loops/001a-mission.md` before building
> Project: `c-launcher` · Loop: `loop-001a` · Repository: existing — inspect before changing · Size: small

## Objective
Let anyone use C-Launcher from a public link, without cloning anything, and make the first seconds say what it is for: structure and guardrails for people who start Claude Code with --dangerously-skip-permissions.

## Context
- Loop 001 delivered dist/c-launcher.html, commit 3c59062. The owner accepted it on 2026-12-22 and gave the go for this loop.
- GitHub Pages was not enabled before this loop.

## Original idea (user’s words)
> Est-ce qu'on est capable d'utiliser la GitHub page pour mettre notre système en ligne? T'sais, je trouve ça quand même lourd que le user doive cloner le repo, rouler l'HTML sur local, puis tout ça. […] Ouais, gros, active ça. Let's go. Puis même de la doc solide, là. Mais genre, tu quelque chose d'accrocheur, quelque chose de stylé. Tu sais, genre, are you starting Claude with skip dangerous permission? Ou, tu sais, tu comprends la position? Tu sais, on vient structurer un peu le lancement des Claude. Tu sais, on vient ajouter un peu de la structure, puis des garde-fous, tu sais.

## The promise — mandatory
The product's promise makes these mandatory. They are in scope even if the loop is small.

- The page still runs nothing, stores nothing and makes no request of its own, online or from disk.
- The message stays honest: permission modes are guardrails, not isolation.

## Decisions
### Confirmed by the user — requirements
- **publish:** GitHub Pages, enabled now — Owner: active ça. Let's go.
- **message:** Question the use of --dangerously-skip-permissions; bring structure and guardrails — Owner's position, in the words above

### Assumed — revisit if the environment says otherwise
- **language:** English for the page and the documents

## Scope
- Enable GitHub Pages and publish the committed file from CI, only when every check passes.
- Opening message built on the owner's position, and a section that gives a better command for each reason to skip permissions.
- A source link next to each choice, and a link to the repository.
- README rewritten around the public link, and a solid guide to launching Claude Code with guardrails.
- Share preview, icon, and project documents updated.

## Out of scope
- New Claude Code options (Loop 002).
- Other repository settings, a custom domain, analytics.

## Loop contract
Follow the loop described in `LOOP.md` at the repository root: **Mission** → **Discover** → **Plan** → **Build** → **Validate** → **Document** → **Report**. If `LOOP.md` is missing, say so in your report and follow these steps anyway.

## Acceptance criteria
- [ ] Experience: From the link to a copied command in three actions, without installing or cloning anything.
- [ ] Experience: On a phone, the message, the first choices and the command are visible without scrolling.
- [ ] https://sonixz.github.io/c-launcher/ serves the same file as the repository.
- [ ] A failing check prevents publication.
- [ ] Every claim about Claude Code comes from an official page that was opened.
- [ ] The browser tests pass on the file from disk, served locally and on the public address.
- [ ] Real use: every form and main flow done in a real browser, as a user would (not only through tests that call the code directly), with screenshots or transcripts in the devlog; what is handed to the user to use (a link, a command, a password) is tried exactly as it is written to them; if that cannot run here, the check is `not_run`, carried over and named in the summary.
- [ ] This mission is saved as `loops/001a-mission.md` and the report as `loops/001a-report.json`.
- [ ] The project documents listed in `LOOP.md` and their diagrams are updated wherever this loop changed what they describe.
- [ ] If the devlog standard is on: `devlog/loop-001a.html` tells this loop and is linked from `devlog/index.html`.

## Risks and unknowns
- A catchy message can overpromise: no claim of safety or isolation.
- The host sees visits, as any host does: the page must say so.

## Honest reporting
The honest reporting rules in `LOOP.md` apply: a test is `passed` only if you ran it and saw it pass; anything not executed is `not_run`. Only the user accepts a loop.

## Report
Write `loops/001a-report.json` (format in `LOOP.md`), starting from these values, then give the user a short summary. Do not add a status or acceptance field.

```json
{
  "schemaVersion": "loop0.report/1",
  "projectId": "c-launcher",
  "loopId": "loop-001a"
}
```
