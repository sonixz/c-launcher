# ADR 0010 · A folder limit made of the two official keys

- **Date:** 2026-12-23 · **Loop:** loop-007
- **Status:** the feature is the owner's request; the way it is built is proposed

## Context

The owner asked for folders in the page and its JSON: “tu peux lire ce répertoire-là, mais tu denies tout le reste. Ou tu peux lire et écrire dans ce répertoire-là, et tu peux lire dans tout le reste, mais tu denies le write”. Then for one more folder: “il y en a un autre qu'on voudrait lire et écrire”.

The obvious way, a deny rule for everything and an allow rule for the folder, does not work. The permissions page says that rules are read deny first and that “an allow rule can't carve an exception out of a deny rule”.

The settings reference, read on 2026-12-23, documents two keys made for this:

- `permissions.blockWritesOutsideWorkingDirectories`: Write, Edit and NotebookEdit refuse paths outside the working directories in every permission mode, Bypass included. Claude Code 2.1.314.
- `permissions.blockReadsOutsideWorkingDirectories`: Read, Grep, Glob and LSP refuse reads outside them. Claude Code 2.1.257.

The working directories are the folder Claude Code starts in, plus those added with `--add-dir`, `/add-dir` or `permissions.additionalDirectories`. The reference adds that no allow rule lets the file tools through either block, and that the keys do not limit shell commands, MCP tools or the programs hooks run.

## Decision

- **Three choices, one at a time, in step 2:** anywhere (the default, which writes nothing), write only here, read and write only here. “Here” is the folder Claude Code starts in, so the page asks for no path.
- **The two keys carry the limit.** They have no flag: with flags they travel as inline JSON after `--settings`, next to the sandbox when it is on.
- **Other folders are typed, one per line,** and shown only once a limit is chosen. They become `--add-dir` with flags and `permissions.additionalDirectories` in the JSON.
- **A folder that would not do what it seems to is refused,** with what to write: the disk root and the home folder, which empty the limit; a pattern, a variable, a network share and `~user`, which Claude Code would not open; the launch folder, which is already open.
- **Each card says “Claude's file tools” and “shell commands not included”.** The notes say what stays open: shell commands, MCP tools and hooks, and that a limit on reads brings more questions for shell commands.
- **PowerShell needs the settings file for a limit.** Inline JSON is already refused there ([ADR 0005](0005-shell-support.md)), and the keys have no flag.

## Alternatives

- **Deny everything, then allow the folder:** does not work, as said above. Refusing it is the point of the page.
- **Allow rules with `dontAsk` mode:** it limits what runs without a prompt, but it changes the mode, and the docs say not to rely on an allow rule such as `Edit(*)` to keep the tool in the working directories.
- **Sandbox paths (`sandbox.filesystem`):** they hold shell commands, not Claude's file tools, and the sandbox does not run on native Windows. Left for later.
- **Ask for the launch folder's path:** the page would hold a path of the visitor's disk for nothing. Claude Code already knows where it starts.
- **A folder picker:** a browser gives a page no real path, and the page promises not to read the disk.
- **Other folders with no limit chosen:** it would only widen access, the opposite of step 2's question.
- **Accept the home folder or the disk root as another folder:** the command would look limited and stop almost nothing.

## Consequences

The limit holds in every mode. Tried on 2026-12-23 with Claude Code 2.1.357, with commands copied from the page: a write outside the folder is refused in Manual and in Bypass, a read too when reads are limited, and an added folder stays writable from `--add-dir` and from the JSON.

It is not a wall. In the same runs, a one-line Python script wrote outside the folder with the write limit on. The cards, the notes and the Limits section say so, and point to the sandbox for shell commands.

The public JSON schema did not list `blockReadsOutsideWorkingDirectories` on 2026-12-23, so an editor may underline it. Claude Code reads it. A test names this one exception and fails when the schema catches up.

The docs name user and managed settings as the places where an added folder counts for the limit. A file passed to `--settings` counted too in the runs above, which the docs do not spell out. In a project's `.claude/settings.json` it does not count, and a note says so.

Claude Code leaves out a folder that does not exist and still starts, so a typing mistake shows only when Claude is refused there. The page cannot check: it does not see the disk.

What the limit does to sandboxed commands comes from the docs only. The sandbox cannot run on the machine used for this loop.
