# Run evidence

Mandatory read from Step 4 of [../SKILL.md](../SKILL.md) before collecting evidence. The runner reads the session rollouts itself and writes `$RUN/codex/result.json`; Use the reviewer rollout and paired call results to verify what the counters suggest. Failures and the retry: [failed-run.md](failed-run.md).

## Record and read

Record in the manifest: `exitCode`, `durationSec`, `threadId`, report hash, `observed` {model, effort, sandbox}, and the `evidence` counts.

- **Model resolution**: `observed` comes from the rollout's `turn_context`. When it is null (no rollout found), label the model as requested but unverified; never infer a resolved model from the entrypoint title. The runner itself fails a run on `model_mismatch` or `sandbox_mismatch`.
- **Skill not loaded** (external-review path, `evidence.expectedReads` is 0): attribute the run as a plain custom-prompt review, never as external-review. Use `expectedReadSamples` to find matching calls. Attribute the skill only if the results returned its contents. Review mode forces its own output schema, so external-review's `Scope:`, `Unavailable checks`, and `Verdict:` lines never reach `last.md`. They are not a load signal on this path, and their absence is not a failure.
- **Findings**: `$RUN/codex/review-output.json` (`ExitedReviewMode.review_output`: `findings`, `overall_correctness`, `overall_explanation`, `overall_confidence_score`). `last.md` can hold only `overall_explanation`. In review mode, no `ExitedReviewMode` means the review did not finish (`reason: review_not_finished`); a plain `codex exec` browser run never has one, so take its evidence as [live-browser.md](live-browser.md) describes (mandatory re-read at this step).
- **Nonzero `evidence.spawnCalls`** contradicts the leaf rules: disclose it.
- In review mode, `evidence.rollout` null or `evidence.reviewSiblings` other than 1 leaves skill load, spawn count, and scope identity unverified; say so, never report them as zero.

Use `evidence.diffReads` as a hint. Read the reviewer rollout directly if the count misses the command. Pair calls with results by `call_id`. Check the corresponding results for successful access to the full recorded patch, in one read or in parts. A failed call, stats, or a partial read alone leaves scope unverified. For uncommitted work, confirm the untracked file listing and reads and match the manifest's paths and hashes. Verified source identity supports attribution. It does not prove line-by-line coverage.

## result.json fields

| Field | Meaning |
|---|---|
| `ok`, `reason` | `reason` is one of `timeout`, `model_rejected`, `nonzero_exit`, `empty_report`, `schema_output_not_json`, `review_not_finished`, `model_mismatch`, `sandbox_mismatch`, `effort_mismatch`; null when ok |
| `exitCode`, `timedOut`, `durationSec`, `threadId` | process facts; `threadId` is the session id |
| `requested` | role, model, effort, sandbox asked for |
| `observed` | model, effort, sandbox from the rollout's `turn_context` (the review sibling's first); null means no rollout was found, so resolution is unverified |
| `usage` | tokens from `turn.completed`; review mode reports zeros there (the reviewer runs in a sibling thread), so treat review usage as unknown, not free |
| `errors`, `notices`, `warnings` | turn errors; CLI notices (config warnings); unverified-model warning |
| `reportPath`, `reportBytes` | `last.md` (the `-o` final message) |
| `evidence.rollout` | parent rollout `$CODEX_HOME/sessions/YYYY/MM/DD/rollout-*-<threadId>.jsonl`; null leaves everything below unverified |
| `evidence.reviewSiblings`, `reviewRollout` | review mode: sibling rollouts with `parent_thread_id` equal to the thread and `subagent: review`; evidence is taken from it only when there is exactly 1 |
| `evidence.exitedReviewMode` | count of `ExitedReviewMode` items in the parent; the last one is written to `review-output.json` |
| `evidence.toolCalls` | `custom_tool_call` exec and `function_call` records counted |
| `evidence.spawnCalls` | `function_call` records named `spawn_agent`; expect 0 |
| `evidence.diffReads` | Tool-call text matching `git diff <base> <head>`, `git diff <base>..<head>` or `git show <head>` (or `git diff <head>` for one SHA), from `--expect-diff`. Check tool results for successful patch access. |
| `evidence.untrackedListed` | command text contained `--untracked-files=all`; verify the listing and subsequent reads |
| `evidence.expectedReads`, `expectedReadSamples` | Tool-call text matching the `--expect-read` path, excluding ones that start with `rg`, `grep`, `find` or `ls`; the first 3 samples (200 chars) |

## Notes

- The parent rollout holds only the `EnteredReviewMode` and `ExitedReviewMode` items; the reviewer's turn lives in the sibling (`multi_agent_version: disabled`, so no spawn tools).
- Skill load: pair matching calls and outputs by `call_id` in `reviewRollout` (plain exec: `rollout`) and confirm successful results returned the skill. A read chained with other commands (for example `Get-Content <file>; git diff ...`) counts. The runner skips only commands that *start* with `rg`, `grep`, `find` or `ls`; a chained search that merely matches the path still needs rejecting by eye.
- The runner does not check for an injected `<name>external-review</name>` block in a user-role message. It is an optional extra signal only: 0.156.0 injects none for exec prompts.
- `--ephemeral` writes no rollout: never use it for reviews.
- Raw event stream: `$RUN/codex/events.jsonl`; CLI stderr: `$RUN/codex/stderr.log`; exact command: `$RUN/codex/run.json`. Record the relevant fields in the manifest.
