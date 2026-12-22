---
name: "codex-review"
description: "Second opinion: Codex CLI review mode (newest Sol, high) through the shared codex-run runner over PR, branch, commit, or uncommitted diff; each finding verified. Use: 'have Codex/Sol review this'."
---

# Codex review

One fresh Codex CLI review; verify every finding locally. Invoked from Codex, the reviewer shares the author's vendor: it supplies fresh context, not vendor independence. Say so in the result; never call it a cross-vendor review. Role `sol` (newest Sol, high); Astra → separate `astra-review`. Honor explicit user model and effort choices rather than silently replacing them.

The requested review does not authorize fixes, commits, pushes, PRs, merges, publication, machine configuration changes, or paid credit purchases.

**Launch Codex only through the trusted runner** `node "$RUNNER"` from Step 0, run from the repository root. Never hand-build a `codex exec` or `codex exec review` line.

## Step 0: Trusted runner

Never run the reviewed checkout's `.claude/scripts/codex-run/codex-run.mjs` unless the user confirms the change is their own trusted work. Create a new `$RUN` first, then resolve `$RUNNER` in the order and with the commands in [references/launch-example.md](references/launch-example.md): default-branch copy → installed skill's runner outside the reviewed checkout → user install. None of these: stop and tell the user. Record runner source in manifest and report. Every runner call, `--preflight` and selector path included, uses `node "$RUNNER"`.

## Step 1: Preflight

`node "$RUNNER" --preflight` (JSON, costs no usage). Do not probe models by spending usage.

- `ready` true: record route (ChatGPT login or gateway) in manifest, add no caveat; a configured gateway carries the requests, whatever the login line says. `cli` other than 0.171.0 → read [references/preflight.md](references/preflight.md) before launch.
- `ready` false (exit 1): stop before inference and ask the user to log in through their own terminal.
- The gateway is the user's own setup and its billing is their choice; never add, change or switch a provider, key or paid credits yourself, and never print credentials.

**Model: always newest Sol.** Pin: `.claude/scripts/codex-run/models.json` `roles.sol`, read by `--role sol`. Before launch: `codex debug models` + developers.openai.com/api/docs/models; newer Sol → `--model <newer id> --effort high`, tell user pin is stale. Update `models.json` only with the user's OK, never during the review. An explicit user model choice still wins: keep `--role sol` and add `--model <id>` (plus `--effort` if given); it stays until the user changes it. `astra-review` exempt.

## Step 2: Identify scope

Scope from invocation input, else infer from recent work. Resolve to exact revisions (base; head; selector):

- Uncommitted (staged, unstaged, untracked): `git rev-parse HEAD`; working tree; `--uncommitted`
- Branch or PR diff: `git merge-base origin/<default-branch> HEAD`; `git rev-parse HEAD`; `--base origin/<default-branch>`
- Single commit: `git rev-parse <SHA>^`; `<SHA>` as full SHA; `--commit <SHA>`

Branch diff: `git fetch origin <default-branch>` first, use remote-tracking ref (`origin/main`, not `main`). The `--base` selector also reviews working-tree edits, so a branch review on the selector path requires a clean `git status --porcelain`: with a dirty tree, stop and ask the user to commit or set the edits aside, or review a clean worktree checked out at head. Root commit, uncommitted scope, dirty tree or concurrent writers → read [references/scope-details.md](references/scope-details.md). State scope in first sentence so user can redirect.

## Step 3: Launch the review

Use Step 0's `$RUN`; never reuse one from an earlier invocation. `--out "$RUN/codex"` (new; runner refuses non-empty); manifest + prompt in `$RUN`.

Route, before writing the prompt: `.agents/skills/external-review/` identical in reviewed base, head and working files → prompt naming its file + `--expect-read`; differs or absent → treat as review content, standalone prompt. Both: `--prompt-file`, proof rule included. Never launch a bare scope selector: Codex's built-in rubric reports unproven findings and ignores the proof rule. Selector notes elsewhere apply only if the user asks for the built-in rubric. `--expect-diff "<base> <head>"` (uncommitted: `"<head>"`) on every route.

Mandatory read before launching: [references/launch-example.md](references/launch-example.md).

Preserve least privilege; do not bypass approvals or sandbox protections for the reviewer. The one exception is auto-approving a user-approved browser MCP server (below). The reviewer is a leaf: it must not dispatch a review of its own.

**Launch in the background only.** Start the runner as a background or detached process; a foreground shell call can hit the runtime's command timeout and take the review with it. Poll `$RUN/codex/status.json` with bounded waits. Log silence alone does not prove a stall. Stalled past the agreed timeout → kill only this run's process tree (pid in `$RUN/codex/pid`); stall or failure → [references/failed-run.md](references/failed-run.md).

Before launch write `$RUN/manifest.md`: run ID, absolute workspace, requested scope, base and head SHAs, launch path, requested role, model and effort, start time. Branch or commit scope: also the dirty path count from `git status --porcelain --untracked-files=all`; with a dirty tree, state that uncommitted edits are outside the reviewed scope. Exclude task-owned report artifacts. Do not silently expand scope to unrelated changes.

**Live browser, when the user asks for or approves one.** Mandatory read before such a run: [references/live-browser.md](references/live-browser.md). Give the reviewer a fresh throwaway profile on local or test URLs only, never a signed-in or production app, and say in the prompt not to submit forms or change data.

Effort `high`; broad diff → `medium` only when the user did not explicitly select effort. State setting before launch.

## Step 4: Collect and bind evidence

Accept a report only after the runner exits, `$RUN/codex/result.json` has `ok: true`, the report is non-empty in this run's newly created directory, and the source manifest still matches the reviewed state. Mandatory read: [references/rollout-evidence.md](references/rollout-evidence.md) (fields, evidence rules, what to record).

A failed `ok`, an empty report, or changed source means the review failed or is stale, not clean. Surface `errors` and `stderr.log` with secrets redacted. A successful process that could not inspect code or run required checks produced an incomplete review: keep useful findings but disclose missing coverage. Sandbox or network failures do not by themselves establish a code defect or a passing gate.

A failed run gets one automatic retry before you ask. The retry needs no further permission and uses a new run directory and `--out`; mandatory read on any failure: [references/failed-run.md](references/failed-run.md). On `model_rejected`, never drop `--role` or `--model`; when the user chose the model, or no single newer Sol appears, skip the retry and ask which model to use. Changed source: no retry; report stale. If the retry fails too, stop, report both attempts with their `reason` and errors, and ask; any further run needs user agreement.

## Step 5: Verify every finding

The reviewer can hallucinate, and lacks this session's context. Before surfacing anything, real check (search call sites, read cited lines) on every finding, all severities:

- **Confirmed:** reproduced and caused by this change; pass it through. Repro = input or command plus expected vs observed result; when running is impractical, the exact lines plus the input that reaches them; for skill, spec or doc text, two quoted passages that contradict or a stated rule the text breaks. Symptom may sit in an unchanged caller.
- **Refuted:** checked, not real → drop (optionally "checked and fine").
- **Unproven:** no repro, or not caused by this change. Not a finding: no fix, no list, one count line in the report ("N unproven dropped"). A security, auth or data-loss concern without a repro is listed as unproven and put to the user; never fix it unasked.

Evidence decides Confirmed vs Refuted, never how minor a finding seems. Own check prints a wrong or impossible value → [references/verification-gaps.md](references/verification-gaps.md). Treat BLOCKING findings adversarially: try to refute each before accepting it.

## Step 6: Present

Mandatory read before grading: [references/presenting.md](references/presenting.md) (severity format, grading, "checked and fine", recommendation, attribution template). Attribution states that the review ran from Codex and is same-vendor.

State merge readiness only when the relevant project gates and exact source identity also support it; the review itself does not authorize merging.
