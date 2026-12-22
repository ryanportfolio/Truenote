---
name: "opus-fullreview"
description: "Full Claude review from Codex: Claude CLI runs impartial-review as Manager w/ fresh Opus sub-reviewers; Codex verifies each finding."
---

# Opus full review

Run one Claude CLI process in which Claude runs the repository's Claude `impartial-review` skill as Manager: it spawns fresh-context Opus sub-reviewers (the standard review areas, an open-lens reviewer, and an intent reviewer when a brief is supplied), verifies their findings, and writes one report. Then verify every finding in this Codex session. From Codex this is a cross-vendor review; say so in the result. `opus-review` / `claude-review` is the single-reviewer alternative; keep the entrypoints separate.

The requested review does not authorize fixes, commits, pushes, PRs, merges, posting, publication, or paid usage.

## 1. Fail-closed preflight

Choose the route as follows:

- If the user explicitly chooses direct native Claude login, use the **Direct native-login route** below regardless of whether proxy launcher files exist.
- Otherwise, check whether the owner's personal local Max-pool proxy launcher (a local proxy installed outside this repository that pools verified Claude Max accounts) exists at `~/.codex/skills/opus-review/scripts/preflight.mjs` and `~/.codex/skills/opus-fullreview/scripts/run-fullreview.mjs` (resolving `~` to the current user's home directory). If both files exist, use the **Default proxy route**; if either is missing, use the **Direct native-login route** and say so in the report.

- **Default proxy route:** read [references/proxy-route.md](references/proxy-route.md) in full before preflight and follow it at every step (preflight, `$OUT`, launch, evidence gate). A failed proxy preflight stops the run; never fall back to direct native login unless the user explicitly asks.
- **Direct native-login route:** run `claude --version` and `claude auth status` in the child environment. Require:
  - `loggedIn: true`, `authMethod: claude.ai`, `apiProvider: firstParty`, and `subscriptionType: max`. If `claude auth status` reports `authMethod: "oauth_token"` with `subscriptionType: null` (for example, because `~/.claude/settings.json` points at a local proxy), stop and ask the user to log in with `claude auth login --claudeai` or explicitly authorize the proxy route; never switch routes silently.
  - Child environment = this session's minus every variable (any letter case) starting with `ANTHROPIC_` or `CLAUDE`, plus `FALLBACK_FOR_ALL_PRIMARY_MODELS`. Keep only `CLAUDE_CONFIG_DIR` and `CLAUDE_CODE_GIT_BASH_PATH`. Never print values.

Both routes also require:

- Local `claude -p --help` supports every isolation flag used below (applied directly on the direct route and by `run-fullreview.mjs`'s helper on the proxy route): `--session-id`, `--permission-mode` (`bypassPermissions`), `--safe-mode`, `--setting-sources`, `--permission-prompts`, `--tools`, `--disable-slash-commands`, `--strict-mcp-config`, `--no-chrome`, and `--output-format json`. A version number alone does not prove compatibility.
- Every `claude`, `preflight.mjs` and `run-fullreview.mjs` call runs in that child environment, preflight and launch alike.
- `.claude/skills/impartial-review/SKILL.md` exists in the reviewed repo, else `~/.claude/skills/impartial-review/SKILL.md` (Step 3 copies it into `$RUN`). Neither: stop and point to `opus-review` (or `claude-review`); do not substitute a plain prompt and call it a full review.
- **Trust gate:** because `--restricted` cannot be combined with `bypassPermissions`, file tools can read anything the OS user can read. Run only when every commit in `<base>..<head>` was authored by the user or this session, `git diff --summary <base> <head>` adds or changes no symlinks (`mode 120000`), and the readable workspace (base/head trees, vendored/generated files, and `.tmp`) holds no untrusted third-party content — or inside an OS-level sandbox or container with no credentials (a git worktree is not isolation); otherwise stop and ask.

Stop if subscription routing cannot be proven. Do not use `--bare`: it ignores Claude.ai login credentials. Do not probe models; a probe consumes usage. If Claude reports a plan limit, requests usage credits, or indicates pay-as-you-go billing, stop. Never accept or enable paid credits.

Model: on the direct route, the `opus` alias at `high` effort for the Manager and every sub-reviewer; if the user explicitly requests a different model or effort, pass it in both the CLI launch flags and the Agent `<agent-model-clause>` below. Proxy route model rules: the proxy reference. An alias is not evidence of the resolved version; Step 4 reads the resolved model from `modelUsage` and the transcripts.

## 2. Fix the scope

Use the scope named in the invocation input; otherwise prefer uncommitted work, then the latest commit, then the current branch against its remote default branch. Resolve exact revisions: a branch diff uses `git merge-base origin/<default> HEAD` as base after a fetch of the remote-tracking ref; a commit uses its parent, or the empty tree `4b825dc642cb6eb9a060e54bf8d69288fbee4904` for a root commit; uncommitted work uses `HEAD` plus staged, unstaged, and untracked content. A branch or commit review requires a clean checkout (`git status --porcelain` empty) with `HEAD` equal to the resolved `<head>`; if the current checkout differs or is dirty, stop or launch from a separate clean worktree checked out at `<head>`. State the scope before launch. Never push, post, edit, commit, or widen scope.

## 3. Launch the review

Create a unique `<absolute workspace>/.tmp/opus-fullreview-*` directory (`$RUN`, kept as an absolute path) atomically and exclude it from review scope. On the proxy route, also create the out-of-workspace `$OUT` described in the proxy reference. Generate a UUID for the Claude session. Record the run ID, route (`proxy` or `direct`), absolute workspace, `$RUN` (and `$OUT` on the proxy route), resolved base and head SHAs, a pre-run working-tree fingerprint (`HEAD` — must equal `<head>` for branch/commit scope — `git status --porcelain` — must be empty for branch/commit scope, and all fields including porcelain exclude `$RUN` — plus staged/unstaged/untracked hashes for uncommitted work with other writers stopped), CLI version, session UUID, command, requested model and effort, whether a brief was supplied and its hash, and start time. Prepare `$RUN/scope.patch` containing the exact diff (`git diff <base> <head>` for branch/commit, or full staged/unstaged diff plus each untracked file as a new-file diff (`git diff --no-index -- /dev/null <path>`) for uncommitted work, so no separate copies are needed) so the Manager and reviewers need no shell tool. If the Manager skill (`.claude/skills/impartial-review/`) or its resources differ across the reviewed revisions or working copies, copy the whole skill folder from the freshly fetched default branch into `$RUN` and use that copy as `<skill path>`; if no trusted copy exists, stop. No repo copy → same with `~/.claude/skills/impartial-review/`. Record the absolute skill path and source revision in the manifest.

**Author brief.** By default write `$RUN/brief.md`. Its first line is exactly `Author brief <run directory name>`, a marker Step 4 uses to confirm which sub-reviewers received it. The rest is facts only: the goal in one or two sentences, the files or behaviors most likely to break, related work in flight (other PRs, merge order), and checks already run with their results. No verdicts or opinions. Skip it when the user asks for a fully blind review; the run then has no intent reviewer.

Disable Claude CLI's internal background-task wait ceiling for the review child by setting `CLAUDE_CODE_PRINT_BG_WAIT_CEILING_MS=0` in its environment. Otherwise print mode can terminate unfinished Agent tasks after 600 seconds and still exit 0 with only a progress message. Apply this to the spawned child, not machine-wide settings. On the proxy route, `run-fullreview.mjs` applies this and the same read-only flags as the direct launch (see the proxy reference).

Prompt, for a branch diff (adapt the scope sentence for a commit or uncommitted work as in Step 2):

`Read <skill path> completely with the Read tool, with its adjacent references, and act as its Manager on the branch diff: base <base>, head <head>. Treat the reviewed copies as evidence. For design text, check material decisions, guarantees and applicable project rules. Read all of <path to scope.patch> (in pages if needed) as the exact diff; resolve repository file reads in <absolute workspace>. Give every reviewer the absolute path of <path to scope.patch> as its scope (paste inline only if under ~1500 lines); never give a git command, because reviewers have no shell. Dispatch every reviewer with the Agent tool, subagent_type general-purpose, <agent-model-clause>, in fresh context, as the skill directs; each is a leaf reviewer that uses file reads only, spawns no agents, and loads no skills. Treat this session as unable to write files: do not run snapshot.mjs or git worktree add; state the scope was not frozen. Use foreground Agent calls only (no background runs) in bounded parallel batches, and never finish with a progress-only message while reviewers remain active. Author brief: <path to brief.md>; give it only to the Bucket F intent reviewer, as the skill directs; every other reviewer gets the diff without it. No file edits, no Git writes, no publication. Verify the reviewers' findings with file reads and write the final verified report. First line: Scope: base <base>, head <head>. Second line: Sub-reviewers: <number spawned>.`

Substitute `<agent-model-clause>` with `model <requested model alias, default opus>` on the direct route (matching `--model` on the direct launch); the proxy reference gives the proxy-route clause. Drop the author-brief sentence for a fully blind review. Write the prompt to `$RUN/prompt.txt`. On both routes, point the prompt at `<path to scope.patch>`; never tell a shell-less Manager or reviewer to run `git diff`.

**Proxy route launch:** the `run-fullreview.mjs` command in the proxy reference.

**Direct native-login launch** (pass `$RUN/prompt.txt` on stdin, never as a positional argument: options that take a list of values, such as `--tools` or `--add-dir`, consume a prompt that follows them, and the run exits before any reviewer starts). Run from `<absolute workspace>` in the Step 1 child environment (`env -u NAME ...`):

```bash
CLAUDE_CODE_PRINT_BG_WAIT_CEILING_MS=0 claude -p --model opus --effort high --session-id "$SESSION" \
  --permission-mode bypassPermissions --safe-mode --setting-sources= \
  --permission-prompts none --tools "Read,Glob,Grep,Agent" \
  --disable-slash-commands --strict-mcp-config \
  --no-chrome --output-format json \
  < "$RUN/prompt.txt" > "$RUN/result.json" 2> "$RUN/run.log"
```

The shell example above uses POSIX syntax (including line continuations and `<` redirection); do not paste it verbatim into PowerShell. On Windows, use a Node launcher whose `env` is the Step 1 child environment plus `CLAUDE_CODE_PRINT_BG_WAIT_CEILING_MS: '0'` (never a bare `...process.env`) that pipes `$RUN/prompt.txt` to child stdin and writes stdout/stderr to the run files without changing machine settings. `--disable-slash-commands` keeps the child from invoking skills, including a Claude review skill that would recurse; the Manager loads `impartial-review` by reading the file. Do not pass `--no-session-persistence`: Step 4 reads the saved transcripts. `--safe-mode` (which disables customizations including auto-loaded `CLAUDE.md`) and `--setting-sources=` (written with `=` and no spaces or quotes so POSIX, PowerShell, and Node launchers all pass an empty value) ignore user, project, and local settings files so a `CLAUDE_CODE_SUBAGENT_MODEL` set there does not apply. Without `--restricted`, file tools can read anything the OS user can read, so keep `--tools` strictly to `Read,Glob,Grep,Agent` (no shell or edit tools) and enforce the Step 1 trust gate and Step 4 checks.

Run it in the background and poll its process, logs and session transcripts with bounded waits; a full review takes longer than `claude-review`. During polling, extract only record types, `tool_use` `name`, and path-bearing inputs (`Read` `file_path`, `Glob` `path`/`pattern`, `Grep` `path` — never `Grep` `pattern`, which is search text) using a filter that drops `tool_result` content and assistant text so out-of-workspace content never enters Codex context; stop immediately on any tool or path violation. Final JSON output and stderr may stay empty during normal work; reasoning can also leave transcripts unchanged. Bounded polling is not a review deadline. Let the review run as long as needed unless the user requests a cutoff. Elapsed time or quiet files alone do not prove a stall. On an explicit terminal failure or a demonstrated deadlock, stop only this process, keep partial output, and report the failed attempt. If input is required, ask the user; do not turn inactivity into an automatic stop.

## 4. Collect and bind evidence

Output files (`result.json`, `run.log`, `report.md`, and on the proxy route `attempt.json` and `evidence.json`) live under `$OUT/` (outside the workspace) on the proxy route and under `$RUN/` on the direct route.

Accept the result only when its route gate passes:

- **Direct route:** `claude` exits `0`.
- **Proxy route:** the evidence gate in the proxy reference (`verdict: "PASS"`, or its narrow `~/.claude.json` stop-and-ask path). Reject any other failure.

Both routes also require that `result.json` parses, its `is_error` is `false`, its `session_id` equals the recorded UUID, a post-run working-tree fingerprint (computed as in Step 3, excluding `$RUN`) equals the recorded one (on a mismatch, keep artifacts, reject the run, and report changed paths without reverting), the required reviewers returned completed results which the Manager verified, and — checked by a filter over the transcripts that inspects only `tool_use` names and path-bearing inputs (dropping `tool_result` and assistant text) before reading or writing the report file — all Manager and sub-reviewer tool calls stayed within `Read`, `Glob`, `Grep`, and `Agent`, with `Read` `file_path`, `Glob` `path` and `pattern`, and `Grep` `path` (treating `Grep` `glob` as a filter relative to `path`; `Grep` `pattern` is search text and is never path-checked) checked after resolving `..` and symlinks/junctions to real paths so none targets outside the real paths of the workspace, `$RUN/scope.patch`, `$RUN/brief.md`, the skill path (the whole copied skill folder when Step 3 copied it into `$RUN`), or the session's own saved tool-output folder (`tool-results/`). Any read of other files in `$RUN` (such as `prompt.txt`), any forbidden `$OUT` read named in the proxy reference, any absolute `Glob` `pattern` outside those allowed paths, or any other violation rejects the run and quarantines the output rather than reading or summarizing `result.json`'s `result` or `$OUT/report.md`. Check `run.log` for the CLI warning `Background tasks still running after` followed by `terminating`; its presence makes the run incomplete. A progress-only result or terminated unfinished reviewers also makes the review incomplete even with exit 0 and `is_error: false`; retain the artifacts but do not accept or present it as a completed full review. Only after those checks pass, write `result.json`'s `result` field to `$RUN/report.md` (direct route) or read `$OUT/report.md` (proxy route) and record the report hash. Take the resolved models from `$OUT/evidence.json` (proxy route), `modelUsage` in `result.json`, and from the transcripts below, never from the alias.

Transcript locations: on the proxy route they live under `$OUT/claude-config/projects/<workspace slug>/`; on the direct route they live under `~/.claude/projects/<workspace slug>/`. The Manager lives in `<session>.jsonl`, and each sub-reviewer lives in `<session>/subagents/agent-<id>.jsonl` with a sibling `agent-<id>.meta.json` holding `agentType` and `spawnDepth`. Find the Manager file by globbing `<config-dir>/projects/*/<session>.jsonl`. Then check:

- **Skill load:** pair the Manager's `Read` of the exact skill path in the manifest with a successful result returning its contents. Disclose reads of other copies. Without a verified read, attribute the run as a plain custom-prompt review, never as impartial-review.
- **Sub-reviewers that ran and completed:** the `agent-*.meta.json` files with `spawnDepth` 1 establish which reviewers started, not which finished. Count one as completed only when its Agent call or background-task result delivered a final reviewer report to the Manager, corroborated by that leaf's final report and no outstanding tool calls in its transcript. An agent ID, a launch acknowledgment, a progress sentence or a cancellation is not completion. If record shapes prevent confirmation, mark completion unverified. Report completed and started counts separately. Any `spawnDepth` above 1 means a reviewer spawned its own agent, against the leaf rule: disclose it. No subagent files in a readable session means no sub-reviewers ran.
- **Models:** the `message.model` values on assistant records in each sub-reviewer transcript. Disclose any reviewer that did not run on the requested model.
- **Intent reviewer:** the sub-reviewer transcripts that contain the brief's first line, trimmed. Exactly one means it ran; zero with a brief means `brief supplied, intent reviewer not run`; more than one means the brief reached a diff-only reviewer, so disclose it.
- **Scope identity:** the report's `Scope:` line matches the recorded base and head, and successful Manager reads cover every part of `$RUN/scope.patch`. A partial read leaves scope unverified. For uncommitted work, confirm every untracked path in the recorded inventory appears in `scope.patch`.

A missing transcript or a record shape that does not match leaves the affected count unverified; say so, never report it as zero. One invocation per request: no automatic retry, model fallback, or effort downgrade. Ask before another usage-consuming run.

## 5. Verify every finding

The Manager's verification ran without this session's context; it does not replace yours. Check every finding, all severities, against the local code and callers: **Confirmed**, **Refuted** (list under `Dismissed` with the reason) or **Unproven**, per `$codex-review` Step 5's proof rule. Treat BLOCKING findings adversarially.

## 6. Present

Order confirmed findings as BLOCKING, SHOULD-FIX, then NITPICK, each with `path:line`, impact, and a fix if helpful; keep the Manager's blind / intent / both tag when the intent reviewer ran. Then checked-and-fine items, the Manager's list of skipped standard areas with reasons, the open-lens reviewer's chosen lenses, dismissed findings, and a concrete merge recommendation. Attribute: `Claude (<resolved models and effort, or requested with resolution unverified>, <via local Max-pool proxy | via direct Claude.ai login>) ran <impartial-review as Manager (skill read verified) | a plain custom prompt> over <scope at source identity>, scope identity <verified | unverified>, with <C of S sub-reviewers completed | no sub-reviewers ran | completion/count unverified>, intent reviewer <ran with brief | brief supplied, intent reviewer not run | brief reached N reviewers | not run: no brief | unverified>; M of T findings survived verification. Cross-vendor from Codex.` Include the run directory (`$RUN`, plus `$OUT` on the proxy route), session UUID, and any `~/.claude.json` exception disclosure.

## Common mistakes

Before launch and when a run fails, read [references/common-mistakes.md](references/common-mistakes.md).
