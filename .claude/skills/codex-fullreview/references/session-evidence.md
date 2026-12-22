# codex-fullreview: session-file evidence shapes and counting script

Mandatory read from `../SKILL.md` Step 4.

## What to record

Accept the report (`$RUN/codex/last.md`) only when `ok: true` (runner exit 0: process exit 0, non-empty report, observed model and sandbox match the requested ones) the source manifest still matches the reviewed state, and required reviewers completed. Record `exitCode`, `durationSec`, report hash, `threadId`, `observed` {model, effort, sandbox} (read by the runner from the rollout `turn_context`), and `usage`. Never scrape `events.jsonl` or `stderr.log` for model or session id: `--json` prints no header.

**Tool-call evidence comes from session files only.** `events.jsonl` and `prompt.md` echo the skill path and the diff, so a grep there for the skill path or for `spawn_agent` proves nothing. The Manager's session file is `evidence.rollout`; `evidence.spawnCalls` counts its `spawn_agent` calls and `evidence.toolCalls` its tool calls. Pass the absolute Manager skill path to `--expect-read` and the session-evidence script. Verify that exact path and its successful result by call ID. Counter matches alone can include other copies. The runner does not count spawned children or the brief marker.

Read this file completely and run the script below with `SID` taken from `result.json` `threadId`; the rules at the end interpret its output. The script's `spawnCalls` must equal `evidence.spawnCalls`; a mismatch leaves the count unverified. Record `evidence.rollout` and all counts in the manifest.

## Session file shapes

The session file is `rollout-*-<id>.jsonl`, where `<id>` is the runner's `result.json` `threadId` (the same file as `evidence.rollout`). The runner writes no `run.log`; the commands pass the `result.json` path as an argument because Git Bash converts `/c/...` paths only in arguments.

In it:

- **Skill load**: set `MANAGER_SKILL` to the absolute path recorded in the manifest. The script identifies matching call IDs and whether results are present. Confirm the paired result returned that exact file's contents.
- **Spawn calls**: records with `"type":"response_item"` whose payload has `"type":"function_call"` and `"name":"spawn_agent"` (namespace `collaboration`); the `arguments` string holds `fork_turns`, `model`, and `reasoning_effort`. A call can fail, so calls are not sub-reviewers. Arguments that do not parse as JSON leave that call's settings unverified; the script reports them instead of crashing.
- **Spawned children**: other session files whose `session_meta` source carries `"thread_spawn":{"parent_thread_id":"<id>"`. Match that exact prefix: a bare `"parent_thread_id"` match also counts `guardian` sessions (`"subagent":{"other":"guardian"}`), which are not reviewers.
- **Completed reviewers**: corroborate the child's terminal assistant report with that report in the Manager's delivery records or a successful wait result. A spawn or status-only notification is insufficient. When either side is unavailable, report completion as unverified.

This format was confirmed on codex-cli 0.156.0: spawn calls and spawned children matched the shapes above, and the skill load appeared as a `custom_tool_call` exec read, with no injected block. Recheck it when the CLI version changes.

```bash
SID=$(node -p "require(process.argv[1]).threadId" "$RUN/codex/result.json")
MARKER=$(head -n 1 "$RUN/brief.md" 2>/dev/null)
node "$COUNTER" "$SID" "${CODEX_HOME:-$HOME/.codex}/sessions" "${MARKER:---no-brief}" "$MANAGER_SKILL"
```

`$COUNTER` comes from the same trusted source Step 1 chose for `$RUNNER`, never from the reviewed checkout (a reviewed change can edit it, and it runs with your permissions): default branch → `MSYS_NO_PATHCONV=1 git show origin/main:.claude/skills/codex-fullreview/scripts/count-evidence.mjs > "$RUN/count-evidence.mjs"` and use that file (empty or absent there → next source); installed skill outside the checkout → its `scripts/count-evidence.mjs`; user install → `~/.claude/skills/codex-fullreview/scripts/count-evidence.mjs`. Record the source in the metadata. The script takes its four arguments in that order from any shell (PowerShell, Python `subprocess`, Git Bash); with no brief pass `--no-brief`, never `""` (Windows PowerShell 5.1 drops an empty argument). Run it by path; never copy its code into a `node -e` string.

## Interpreting the counts

- **Started reviewers = spawned children.** Count as completed only when the Manager received the final report and the leaf transcript corroborates delivery. If delivery cannot be checked, mark completion unverified. Disclose `spawnCalls - spawnedChildren` as failed spawns. If children exceed calls, or the session file is missing or does not match this shape, the count is unverified: report it that way, never as zero and never as the Manager's own claim.
- **Intent reviewer = children whose session file contains the brief's first-line marker** (`briefedChildren`; `null` when no brief was supplied). Exactly one means the intent reviewer ran. Zero with a brief supplied means it did not run: the attribution says `brief supplied, intent reviewer not run`, never `ran with brief`. More than one means the brief reached a diff-only reviewer, so that run has no diff-only layer free of the author's framing; disclose it. An unreadable session file leaves the intent reviewer unverified.
- **Zero children** in a readable session file means **no sub-reviewers ran**: the run was a single-context review by the Manager, and the attribution says so plainly.
- A spawn with `fork_turns` other than `"none"`, or with a different model or effort, is disclosed with its actual settings.
- **Skill not verified**: a matching call, spawned child, or report header does not prove the Manager received the skill contents. Without the successful read, attribute the run as a plain custom-prompt review.

## Scope identity

Check scope identity: require a matching `Scope:` line and successful full patch access in the Manager's rollout. Stats, failed or partial reads leave it unverified. For uncommitted work, confirm the untracked listing and file reads, and match dirty paths and recorded hashes. Missing evidence leaves scope unverified. A mismatched scope is outside the recorded review.
