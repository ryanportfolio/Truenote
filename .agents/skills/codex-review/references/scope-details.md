# Scope details

Read from Step 2 of [../SKILL.md](../SKILL.md) when the scope is a root commit or uncommitted work, the working tree is dirty, or other writers may change the workspace during the run.

| Scope | Base SHA | Head | Runner selector |
|---|---|---|---|
| Uncommitted work (staged, unstaged, untracked) | `git rev-parse HEAD` | working tree | `--uncommitted` |
| Branch or PR diff | `git merge-base origin/<default-branch> HEAD` | `git rev-parse HEAD` | `--base origin/<default-branch>` |
| Single commit | `git rev-parse <SHA>^`, or the empty tree for a root commit | `<SHA>`, resolved to a full SHA | `--commit <SHA>` |

- Branch diff: a fetch updates only the remote-tracking ref, so a local branch name can silently compare against a stale base.
- Dirty tree: the two prompt routes review committed changes `base..head` only; with a dirty tree, state that uncommitted edits are outside the reviewed scope. (The `--base` selector dirty-tree stop stays in SKILL.md Step 2.)
- Root commit: a root commit has no `<SHA>^`: on either prompt route use the empty tree `4b825dc642cb6eb9a060e54bf8d69288fbee4904` (`git hash-object -t tree /dev/null` in a SHA-1 repository) as base; the selector path keeps `--commit <SHA>`.

## Manifest additions (Step 3)

- The runner adds `$RUN/codex/run.json` (exact command, requested model, effort and sandbox, selector, disabled MCP names).
- For uncommitted work, add staged and unstaged diff identities and relevant untracked path and content hashes; a HEAD SHA alone does not identify that content.
- For a branch or commit scope the working tree is out of scope: record the dirty path count from `git status --porcelain --untracked-files=all` and note those paths as excluded, without hashing them.
- Use an isolated snapshot if concurrent writers cannot stop.
