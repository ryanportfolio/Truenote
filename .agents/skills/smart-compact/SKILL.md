---
name: "smart-compact"
description: "$smart-compact or /smart-compact outside Claude Code: write a priority-ordered summary of this session and shrink history to it. Claude Code runs its own smart-compact plugin instead."
---

# smart-compact outside Claude Code

Claude Code's `/smart-compact` is a plugin (`.claude/skills/smart-compact/`): a fork writes custom `/compact` instructions, then `/compact` runs with them. Other runtimes have no `/compact` that takes instructions, so do both steps yourself: write the summary, then put it in place of old history. User-invoked only.

## 1. Write the summary

Review the whole conversation. Keep, in priority order:

1. User's goal for the session and standing instructions or preferences (style, scope limits, things to never do).
2. Current state: repo, branch, worktree path, PR URL, last commit SHA, deploy or preview URL, files created or changed.
3. Decisions made and the reason for each, incl. options the user rejected.
4. What is verified and how; what is still unverified.
5. Open work: next concrete step, pending questions to the user, background tasks still running.
6. Failed approaches and gotchas that would otherwise be retried.
7. Exact identifiers verbatim: paths, commands, error strings, IDs, numbers.

Drop resolved tangents, raw tool output, superseded plans, anything re-readable from files or project instruction files. Never invent a fact; unknown state item → leave it out. Under about 300 words; cut from the bottom of the list first. Session replies follow a named style (caveman, say) → first line `Always use <that style>.`

```text
Always use <reply style>.
Goal: <one line>.
Keep: <standing user instructions>.
State: <branch, worktree, PR, SHA, files>.
Decisions: <decision, why>; ...
Verified: <what, how>. Unverified: <what>.
Next: <next step>; open questions: <...>.
Don't retry: <failed approach, cause>.
Verbatim: <paths, commands, errors>.
```

Omit any line with nothing to say.

## 2. Put it in place

- History file the model may edit (Harness-Core `transcript.json`): first write a full copy of it, unchanged, next to the session's log (Harness-Core: `log/transcript.before-compact-<time>.json`), and name that path in the summary's `Verbatim:` line; no copy written → do not shorten. Then keep the first user message unchanged, add the summary as one new assistant message after it, keep every later user message that amends, narrows or revokes an earlier instruction or approval as a user message (unchanged, in order), keep the current turn's items, drop the rest. Do not rewrite an old item's text in place; old items keep their ids. Write the file with the file-edit tool or a script that writes UTF-8, then read it back once to confirm it parses. State "compacted" only after that check.
- Runtime with a plain `/compact` (Codex) and no editable history: show the summary block, then tell the user to run the runtime's compact command or start a new session with the block pasted as its first message. Never claim history shrank.
- Neither: show the block and say history was not changed.

Never print secrets or tokens into the summary; name the file or variable that holds them instead.
