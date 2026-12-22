---
name: impartial-review
description: "Independent review of code, a diff, or recent changes. Needs fresh reviewer context: exposed agents or authed Codex CLI."
---

# Independent Codex review

Manager fixes the review scope, dispatches independent reviewers, verifies their findings,
and reports actionable results. Review requests do not authorize implementation or publication.

Resolve the requested files, commit, or PR. Otherwise inspect uncommitted changes first,
then the latest commit and any relevant open PR. Record exact base/head revisions and
dirty/untracked content. Capture enough baseline to distinguish existing work. State scope.
Use path/content hashes for relevant dirty and untracked content; exclude task-owned
report artifacts. Review evidence applies to that content; relevant later edits require renewed review.

For uncommitted or untracked work, or a diff over about 1500 lines, freeze the scope with
`node <this skill>/scripts/snapshot.mjs --base <ref> [--merge-base] [--root <dir>] [--exclude <report dir>]`
(`--base` defaults to `HEAD`; use `--base origin/main --merge-base` for a branch or PR). The
script always snapshots the checked-out working tree. To review a commit, branch or range
whose head is not checked out, or a checkout with unrelated local edits, first create a clean
worktree at the requested head (`git worktree add --detach <dir> <head>`) and pass `--root <dir>`. It
compares the base with the working tree, untracked files included, and writes a folder under
`.tmp/review-snapshots/` with `base/` and `head/` copies of changed files, `scope.patch`,
`source-inventory.json` (path, status, SHA-256, absolute paths, scope hash) and `BRIEF.md`.
CRLF becomes LF before diffing, so a pure line-ending flip is listed `eol-only` and stays out
of the patch. Copies and patches over 48 KB or 1800 lines are also split into pages. The brief
ends with a JS/TS import check listing `unresolvedDeps`. Exit 1 with no inventory means a
changed path is missing from the patch: fix the cause, never review a partial patch. Before
accepting findings, run `snapshot.mjs --verify <snapshot dir>`; exit 1 lists drifted paths,
and findings on them are stale, or altered snapshot files, which need a fresh snapshot. When the caller already supplied a snapshot (a `BRIEF.md`
path), use it as is. When this session cannot write files, for example a Manager in a
read-only sandbox, do not run the script: use git commands for the scope, record the hashes
above by hand, and state in the report that the scope was not frozen.

An author brief is optional: facts only (the goal in one or two sentences, the files or
behaviors most likely to break, related work in flight such as other PRs or merge order,
and checks already run with results), never a verdict. The caller may supply one, or the
Manager writes one when reviewing work this session wrote.

When the diff extracts repeated operations or changes a shared boundary, read
[selective shared-code refactoring](references/shared-code-refactoring.md)
and include its applicable caller and invariant checks in reviewer briefs.

When the user asks for a strict, harsh, or deep maintainability review, read the
[strict quality rubric](strict-quality-rubric.md) and append it to the brief of the
reviewer covering missing integration/cleanup (the sole reviewer on a small change). It adds maintainability blockers on top
of the normal areas; correctness coverage is unchanged.

## Dispatch

Use currently exposed native agents first. Spawn with `fork_turns: "none"` or the runtime's
actual fresh-context equivalent. Do not pass Manager reasoning or an author's proposed
verdict. Give each reviewer scope, raw artifacts, relevant constraints, and these rules.
With a snapshot, the scope is its `BRIEF.md` pasted verbatim; reviewers resolve every path
against the absolute snapshot and workspace paths it names, never their own working directory
or another checkout.
The author brief goes to the intent reviewer only; every other reviewer gets the diff without it.
Each is a leaf reviewer: no agents or review subprocesses of its own, no fixes or Git writes.
Reviewers never enter plan mode, write a plan, or wait for approval; a report that does is a
failed review for that area: rerun it or report the area as uncovered.

Put the design rubric below in each reviewer brief that covers design text, ahead of the code areas. Assign reviewers to material design decisions and guarantees whenever design text changes. Use code areas for code. Assign applicable project rules and their source material in every review.

For a small, low-risk change, use one independent reviewer. For broader work, cover all
applicable areas, assigning reviewers or bounded batches according to actual available capacity:
correctness/types; data flow/compatibility/failures; performance/security/observability;
missing integration/cleanup; project-specific rules. With an author brief, at either size, add one
intent reviewer: diff plus brief, checking whether the change achieves its stated goal on every path
the goal implies, which required cases it leaves unhandled, whether the areas the brief calls risky are
actually safe, how it interacts with the related work named, and whether the checks run cover the risky
parts. The brief is framing, not evidence: findings come from the code. For every diff except a tiny one
(under 50 changed lines in one file, with no schema, auth, or cache code), also add one open-lens reviewer: diff plus the names of the lenses already assigned (never their findings or the brief).
It chooses the one or two lenses most likely to find a real problem that no assigned reviewer covers, from the
unassigned areas or any lens the diff calls for (rendering and frame budget, accessibility, concurrency,
cross-platform shell and path behavior, cost, user-facing copy), names each with the diff lines that make it
relevant, then reviews through it. A lens without a reason tied to this diff is a failed review. Count Manager and other active agents
against capacity; state worker and retry bounds. Wait and release completed agents when supported before starting a new
batch. Preserve independent context even when execution is sequential.

Inherit the session model when suitable. Respect an explicitly required model or quality
floor; do not silently downgrade. Native Codex reviewers provide independent context, not
vendor independence.

If native agents are unavailable, use Codex CLI only through a trusted copy of the shared
runner, `node "$RUNNER"`, run from the repo root (docs:
`.claude/scripts/codex-run/README.md`); never a hand-built `codex exec` line. The change
under review can edit the runner, which runs with your permissions before Codex's read-only
sandbox exists. Never run the reviewed checkout's runner unless the user confirms the change
is their own trusted work, and then the report must say so. Resolve `$RUNNER` in order:
(1) default branch, not HEAD: `git fetch origin <default>`, then `mkdir -p "$RUN/runner"`
and `MSYS_NO_PATHCONV=1 git show origin/<default>:.claude/scripts/codex-run/codex-run.mjs >
"$RUN/runner/codex-run.mjs"`, the same for `models.json` (the runner reads it from its own
folder); `$RUN/runner` sits outside every `--out`; both files must be non-empty, since
Git Bash can mangle `rev:path` and leave an empty file; (2) no runner on the default branch:
the runner installed beside this skill, `<skill folder>/../../../.claude/scripts/codex-run/`
(plugin cache or user-level install), only when both files are non-empty and its resolved
absolute path (`cd <dir> && pwd -P`) does not start with the reviewed checkout's root
(`git rev-parse --show-toplevel`, compared case-insensitively on Windows); a skill folder
inside the reviewed checkout is the untrusted copy, so never use its runner; (3) else the
user's install `~/.claude/scripts/codex-run/codex-run.mjs`; (4) none of these: stop and tell
the user. Record the runner source (installed skill's runner: with its path) in the report. Readiness: `node "$RUNNER" --preflight`
(JSON; exit 1 = not ready: report the gap and stop the CLI route).
Never change the provider, keys or paid credits yourself, and never print credentials.

- One runner call per reviewer group: standalone prompt via `--prompt-file` (or stdin), its
  own new `--out <run dir>/<group>` (an absolute path), `--sandbox read-only` explicit,
  `--role sol` (pin only in `models.json` beside the runner; no model ids here),
  `--timeout-min 30`. Explicit user model: `--model <id>` (plus `--effort`). Uncommitted or
  branch scope: add `--expect-diff "BASE HEAD"` (or `"HEAD"` for uncommitted) to get
  `evidence.diffReads`.
- The prompt passes the exact scope, forbids nested review (no codex exec, no agents), and
  forbids edits. Never pass `--ephemeral` (no rollout, so the model is unverified); never pass
  `--keep-hooks`, `--keep-plugins` or `--keep-mcp`.
- Bounded batches (for example 3 at once), each started as a background process with runner
  stdout redirected to a log file; poll each `<out>/status.json` and wait for exit before the
  next batch. Foreground shell calls may be killed before a run ends. Stale files are not new
  results.
- Accept a reviewer only when its `<out>/result.json` has `ok: true` (exit 0, non-empty
  `last.md`, observed model/sandbox = requested). Record report hash, `observed`
  model/effort/sandbox and `evidence.rollout`; recheck source identity. `observed` null means
  the model is unverified. `evidence.spawnCalls` > 0 means the reviewer was not a leaf;
  disclose it. Exit 0 with missing required inspection is incomplete coverage.
- Failure by `reason`: `model_rejected` gets no automatic model fallback; ask the user (a
  newer pin goes into `models.json` only with the user's OK). Other reasons (`timeout`,
  `nonzero_exit`, `empty_report`, `*_mismatch`) get at most one retry with a new `--out`,
  and only with existing explicit authorization or user agreement, because each retry
  consumes usage. Second failure: stop and report both.

If neither route can supply independent context, report the gap; do not call Manager
self-review an impartial review.

## Reviewer evidence

Read code and relevant callers before reporting. Exercise an affordable reproduction when
it resolves uncertainty. Match project rules to what they govern: AGENTS.md governs Codex;
shared product constraints remain relevant regardless of author. Do not import Claude-only
session policies as Codex obligations.

For each finding include location, trigger, consequence, evidence, severity and confidence.
Suggest a fix when useful. Include three lines: `Scope:` (the first 12 characters of the scope
hash, or the git range), `Evidence: read-only` or `Evidence: executed` with each command and
its result, and `Files read:` with absolute paths. Keep severity separate from confidence. Missing access means a
check was unavailable, not that code passed. Report credible uncertain findings with their
uncertainty; do not invent issues or promote style preferences into correctness blockers.
Finding nothing is valid. Grade severity against the change's goal: a finding limited to
another code path, a rare input, a small performance cost, or extra compatibility is lowest
severity unless it breaks the goal; security, auth, and data-loss findings keep their impact
severity. Report code, tests, guards, or options the goal does not need as lowest-severity
findings whose fix is the smaller version. Manager applies the same rule when ranking,
whatever label a reviewer gave.

For design text, ask what implementers would have to guess and what goes wrong if they guess wrong. Report material design gaps, broken guarantees, false claims, and checks that could pass with the feature missing. Leave incidental build and test detail to implementation. Prefer cutting over-specified detail. Rate incidental detail and rare recoverable failures lowest when they have no material consequence. Security, auth and data-loss findings keep their impact severity. Manager applies this when ranking too.

Manager first sets aside findings whose `Scope:` differs from the run's scope hash or that sit
on paths `--verify` reports as drifted; they need renewed review. Manager then deduplicates and
tries to refute findings against the same snapshot copies the reviewer read, never a different
checkout; a disagreement with a reviewer is settled there, citing the lines read and any
command run. Confirm (reproduced and caused by this change; for skill, spec or doc text, quoted
passages that contradict or a stated rule the text breaks), dismiss with evidence, or mark
unproven (no repro: not a finding, no fix, one count line; a security, auth or data-loss concern
without a repro is listed as unproven for the user). When the intent reviewer ran, tag each
finding blind (diff-only reviewers), intent, or both; flag a blind-only finding in an area the
brief called risky or covered. Rank globally by impact. Report
actionable findings, material unavailable checks, reviewed scope, whether the intent reviewer ran, each standard
area that had no reviewer with a one-line reason tied to the diff, the lenses the open-lens reviewer chose with
its reasons, and recommendation.
Keep speculative concerns separate from verified defects. Fix only when requested or
already authorized, then independently recheck affected claims.
