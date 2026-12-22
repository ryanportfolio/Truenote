---
name: "external-review"
description: "Explicit $external-review, or a launcher prompt naming this file. Single-context leaf review of exact diff scope: no agents, nested reviews, or edits."
---

# External leaf review

One reviewer, one fresh context, one exact scope. The launcher that invoked this skill
owns dispatch, verification of findings, and any fixes. Single-context review is the
designed mode here, not a gap: do not suggest or mention spawning sub-reviewers as a
missing step.

## Scope identity

Resolve exact base and head SHAs from the invocation, or from the stated selector
(branch, commit, PR, uncommitted changes). When head differs from the checked-out
`HEAD`, read head content with `git show <head>:<path>` and the change with
`git diff <base> <head>`, not from the working tree. Dirty and untracked content is in
scope only when the selector includes the working tree, as in an uncommitted review;
then record the relevant paths with content hashes. State the scope before reviewing.
If the scope cannot be resolved to exact revisions and content, report that and stop;
do not guess a base, widen to unrelated history, or review a different diff.

## Review areas

Apply the design rubric to proposed behavior and interface specs. Review applicable project rules in every diff. For code, cover these areas:

1. Correctness and types.
2. Data flow, compatibility, and failure handling.
3. Performance, security, and observability.
4. Missing integration and cleanup: callers, config, docs, tests, and generated files the change should have touched.

Project rules: check AGENTS.md and applicable shared product constraints. Claude-only session rules do not govern Codex.

When the diff extracts repeated operations or changes a shared boundary, read
[selective shared-code refactoring](references/shared-code-refactoring.md) and apply its
caller and invariant checks.

## Evidence

Read the changed code and its relevant callers before reporting. Run an affordable
reproduction when it resolves uncertainty, using read-only commands only. The run may be
in a read-only sandbox: a check that needs writes, installs, or network is reported as
unavailable, never as passed. Missing access means a check was unavailable, not that the
code passed.

Report a finding only with a repro that this change caused: the input or command plus the
expected vs observed result; when running is unavailable, the exact lines plus the input that
reaches them; for skill, spec or doc text, quoted passages that contradict or a stated rule the
text breaks. Put the repro in the finding. No repro → leave it out, except a security, auth or
data-loss concern: report it marked unproven. Do not invent issues or promote style
preferences into correctness findings. Finding nothing is valid.

Grade severity against the change's goal, taken from the launcher's prompt or else the
commit messages and the diff. A finding limited to another code path, a rare input, a small
performance cost, or extra compatibility is P3 unless it breaks that goal; security, auth,
and data-loss findings keep their impact severity. Report code, tests, guards, or options the
goal does not need as P3 findings whose fix is the smaller version.

**Design rubric.** Ask what implementers would have to guess and what goes wrong if they guess wrong. Report material design gaps, broken guarantees, false claims, and checks that could pass with the feature missing. Leave incidental build and test detail to implementation. Prefer cutting over-specified detail. Rate incidental detail and rare recoverable failures lowest when they have no material consequence. Security, auth and data-loss findings keep their impact severity.

## Hard limits

- Leaf reviewer. Spawn no agents and start no subprocess review or nested review; never
  run `codex exec` or any other reviewer CLI.
- Invoke no other skill or review workflow.
- No file edits, no Git writes, no publication (comments, PRs, pushes, messages).
- Current system, developer, sandbox, approval, and user instructions win.

This is a fresh-context review by one reviewer. Do not claim multi-reviewer coverage or
vendor independence.

## Report

Keep it concise and in this order, so the launcher can parse it. If the runtime
prescribes an output schema, follow it and include these fields.

1. `Scope: <base>..<head>`, plus in-scope dirty or untracked paths with hashes, or `clean`.
2. Findings, ordered by severity (P0 critical, blocks release; P1 high; P2 medium;
   P3 low). Each has:
   location (`path:line`), trigger, consequence, evidence, severity, and confidence
   (high, medium, low). Suggest a fix when it helps resolve the finding. Keep severity
   separate from confidence.
3. `Checked and fine`: areas and specific risks inspected with no finding.
4. `Unavailable checks`: what could not be run or read, and why.
5. `Verdict:` one line.
