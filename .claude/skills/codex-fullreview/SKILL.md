---
name: codex-fullreview
description: "Full multi-agent Codex review: Codex (via the codex-run runner, role sol = newest Sol, high) runs impartial-review as Manager with fresh sub-reviewers, then each finding verified. Use: /codex-fullreview, 'full Codex review with sub-reviewers'."
---

# Codex full review: multi-agent second opinion

One Codex CLI process runs the repo's `impartial-review` skill as Manager: fresh-context sub-reviewers over an exact scope, verified findings, one report. Then verify every finding locally. From Claude = cross-vendor; from Codex or another GPT lead = fresh context, not vendor independence: say so in the attribution. Keep entrypoints separate: single-context → `codex-review`; Astra/medium → `astra-fullreview`.

The requested review does not authorize fixes, publication, machine configuration changes, or paid credit purchases.

## Step 1: Preflight

Launch only through a trusted runner, `node "$RUNNER"` from the repository root; never hand-build a `codex exec` line. Never run the checkout's runner unless the user confirms the change is their own trusted work, and then the report must say so. After creating the run directory (Step 3), resolve `$RUNNER` per [references/launch-prompts.md](references/launch-prompts.md): default-branch copy → installed skill's runner outside the reviewed checkout → user install → else stop and tell the user. Record runner source in run metadata and report.

`node "$RUNNER" --preflight` (exit 1 = not ready); record `cli`, route. Never probe models by spending usage. `cli` not 0.171.0 → preflight.md. When preflight reports `ready: false`, stop before inference and ask the user to log in through their own terminal. The gateway is the user's own setup and its billing is their choice; never add, change or switch a provider, key or paid credits yourself, and never print credentials.

**Require the native Manager skill.** Pick `impartial-review` copy per [references/preflight.md](references/preflight.md): repo copy matching reviewed revisions → default-branch copy in run dir → global `~/.agents/skills/impartial-review/SKILL.md` (absolute path, used wherever prompts name the skill). If neither the repository copy nor the global copy exists, stop before inference: say that this entrypoint needs that skill and point to `codex-review`. Do not substitute a plain prompt and call it a full review.

**Model: role `sol`** (newest Sol, high). Pin only in `models.json` beside the runner (`roles.sol`); prompt needs the literal id for sub-reviewers → read it from the trusted runner's copy. Newer Sol in `codex debug models` or developers.openai.com/api/docs/models → tell user pin is stale. Update `models.json` only with the user's OK, and never edit it during a review. An explicit user model or effort choice wins: keep `--role sol`, add `--model <id>` (`--effort <e>` if chosen), with the same id in the prompt, and keep it until the user changes it. `astra-fullreview` exempt.

## Step 2: Identify scope

`$ARGUMENTS` scope, else infer from recent work. Resolve to exact revisions (base; head):

- Uncommitted (staged + unstaged + untracked): `git rev-parse HEAD`; working tree
- Branch / PR diff: `git merge-base origin/<default-branch> HEAD`; `git rev-parse HEAD`
- Single commit: `git rev-parse <SHA>^` (root commit: empty tree `4b825dc642cb6eb9a060e54bf8d69288fbee4904`); `<SHA>` as full SHA

Branch diff: `git fetch origin <default-branch>` first, use remote-tracking ref (`origin/main`, not `main`). Branch review = committed `base..head` only: check `git status --porcelain` is clean first, or state that uncommitted edits are outside the reviewed scope. State scope in first sentence so user can redirect.

## Step 3: Launch the review

New run dir atomically (`mktemp -d`; PowerShell: GUID-named); never reuse one from an earlier invocation. `--out "$RUN/codex"` (new; runner refuses non-empty). Plain exec mode (no `--review`; review mode has no spawn tools), `--sandbox read-only` explicit, prompt in `$RUN/prompt.md` via `--prompt-file`, never as CLI argument. Prompt names exact Manager skill path, scope, sub-reviewer settings.

**Mandatory read before launch:** [references/launch-prompts.md](references/launch-prompts.md): runner command, complete prompt per scope, prompt-file and flag rules. Read completely; use the prompt for the resolved scope.

**Author brief.** Default: write `$RUN/brief.md` before launch per [references/author-brief.md](references/author-brief.md) (mandatory read). Skip only when the user asks for a fully blind review.

Preserve least privilege; do not bypass approvals or sandbox protections for the Manager or its sub-reviewers. Effort `high`; broad diff → `--effort medium` (same in prompt) only when the user did not explicitly select effort. State setting before launch.

`--timeout-min 60`. Launch in the background (Claude Code: Bash `run_in_background: true`), stdout to `$RUN/runner.log`, never through `head` or `tail`; poll `$RUN/codex/status.json`, wait for exit. A foreground tool call is killed at the harness ceiling (10 minutes for the Claude Code Bash tool) and takes the review with it. Before launch write `$RUN/manifest.json` (fields: launch-prompts.md). Do not silently expand scope to unrelated changes. Stall or slow progress → [references/failed-run.md](references/failed-run.md).

## Step 4: Collect and bind evidence

Read `$RUN/codex/result.json` after exit. Accept `$RUN/codex/last.md` only when `ok: true`, the source manifest still matches the reviewed state, and required reviewers completed. Otherwise report incomplete coverage and retain independently verified findings without counting the run as a full review. A successful process that could not inspect code or run required checks has an incomplete review: disclose the missing coverage; a check that needs writes, installs, or network is unavailable, not passed. Sandbox or network failures do not by themselves establish a code defect or a passing gate. If `observed` is null or `warnings` says unverified, label the model as requested but unverified; never infer a resolved model from the entrypoint title.

**Mandatory read before counting:** [references/session-evidence.md](references/session-evidence.md): what to record, evidence sources, counting script, rules for reviewers, intent reviewer, skill load, scope identity. Tool-call evidence comes from session files only. Zero spawned children = no sub-reviewers ran; say so plainly.

Nonzero exit, missing/empty report, or changed source means the review is failed or stale, not clean. Surface the relevant error with secrets redacted.

A failed run gets one automatic retry before you ask. The retry needs no further permission and runs in a new run directory; mandatory read on any failure: [references/failed-run.md](references/failed-run.md). On `model_rejected`, never drop `--role`/`--model`; when the user chose the model, or no single newer Sol appears, skip the retry and ask which model to use. Changed source: no retry; report stale. If the retry fails too, stop, report both attempts with their `reason` and `errors` (secrets redacted), and ask; any further run needs user agreement.

## Step 5: Verify every finding (precision stage)

Manager's verification is same-vendor, lacks this session's context; does not replace yours. Before surfacing, real check (`grep` call sites, read cited lines) on **every** finding, all severities:

- **Confirmed**: reproduced and caused by this change, pass it through. Repro = input or command plus expected vs observed result; when running is impractical, the exact lines plus the input that reaches them; for skill, spec or doc text, two quoted passages that contradict or a stated rule the text breaks. Symptom may sit in an unchanged caller.
- **Refuted**: checked, not real → drop (optionally "checked and fine").
- **Unproven**: no repro, or not caused by this change. Not a finding: no fix, no list, one count line in the report ("N unproven dropped"). A security, auth or data-loss concern without a repro is listed as unproven and put to the user; never fix it unasked.

Evidence decides Confirmed vs Refuted, never how minor a finding seems. Treat BLOCKING findings adversarially: try to refute each before accepting.

## Step 6: Present

Mandatory read before writing the report: [references/presenting.md](references/presenting.md) (severity format, "checked and fine", recommendation, attribution template, Manager tags, skipped areas).

State merge readiness only when the relevant project gates and exact source identity also support it; the review itself does not authorize merging.
