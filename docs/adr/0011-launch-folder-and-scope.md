# ADR 0011 · A typed launch folder and a tree of the scope, no folder picker

- **Date:** 2026-12-23 · **Loop:** loop-007a
- **Status:** the launch folder and the wish to see the permissions are the owner's; how they are built is proposed

## Context

With the folder limit of [ADR 0010](0010-folder-limit.md), “here” is the folder the command is run in, and nothing in the command says which folder that is. The owner asked for an “Open Local Folder” button to pick full paths, “pour s'assurer […] d'où est-ce qu'on lance Claude, puis c'est quoi sa portée”.

A browser does not give a page the full path of a folder. Checked in Chromium on 2026-12-23: the handle that a folder picker returns holds a name and a kind, and the files of a folder input hold a name and a path relative to the folder. Both give the page access to the folder's content, which this page promises never to read.

Told this, the owner chose: “ajoute launch folder directement”, and added a wish: “visualiser les permissions, visualiser peut-être le tree”.

## Decision

- **A launch folder is typed or pasted, and is optional.** The command then starts with a move to it: `cd <folder> &&` in bash and zsh, `Set-Location -LiteralPath <folder> -ErrorAction Stop;` in PowerShell, which has no `&&` before version 7. In both, Claude does not start when the folder is missing.
- **It is never in the JSON.** Where a command runs is not a setting of Claude Code.
- **A full path only:** starting with `/`, `~/` or a drive letter. A relative path would depend on where the terminal is, which is what the field removes. With a folder limit, the disk root and the home folder are refused, as for other folders.
- **One pair of quotes around a pasted path is removed,** in both folder fields. “Copy as path” in Windows Explorer adds them, and Claude Code leaves out a folder it does not find without saying so.
- **The scope is drawn as a small tree,** beside the fields: the launch folder, the other folders, the files closed by the two ready-made file rules, and everywhere else. Each row says whether reading and writing are open or refused, in words and marks.
- **Open and refused use no risk colour.** They are not risk levels, and the accent colour stays for what can be clicked.
- **The tree says what it is:** about Claude's file tools, drawn from the choices, with one sentence for what shell commands can still do and one for what “open” means.
- **No folder picker and no file input.**

## Alternatives

- **A folder picker:** it gives a name, not a path, asks for access to the folder's content, and exists only in some browsers.
- **Dragging a folder onto the field:** what a browser receives differs from one system to the next, and is never a promise of a path.
- **The launch folder as an added folder (`--add-dir`):** it would open the folder without starting there, so “here” would still be unknown.
- **Running the move in a subshell,** so the terminal stays where it was: Claude Code would start the same way, but the line is harder to read, and PowerShell has no equal form.
- **Listing the real files in the tree:** the page would have to read the disk.
- **Drawing typed deny rules in the tree:** a pattern such as `Read(!.env.example)` or `Edit(**/migrations/**)` has no single place in it. They are counted under the tree instead.
- **Green and red for open and refused:** the page keeps those colours for risk, and open is not safe.

## Consequences

The command can carry its own scope: pasted from any folder, it starts Claude in the launch folder. Tried on 2026-12-23 with Claude Code 2.1.357: pasted from another folder, the file Claude wrote “here” landed in the launch folder, and a write outside was refused. With a folder that does not exist, nothing started, in bash and in Windows PowerShell 5.1 with a stand-in for `claude`.

After Claude exits, the terminal is still in the launch folder. A note says so.

The tree is a picture of the settings, not of the disk. It cannot know whether a folder exists, and it does not draw typed rules. “Open” means the folder limit lets a call through: the permission mode still decides when Claude asks, and the tree says so.

What the tree's sentence says about sandboxed commands comes from the docs: the sandbox cannot run on the machine used for this loop.
