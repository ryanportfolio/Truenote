---
name: merge
description: "Merge PRs: 4 fresh-context Opus self-reviewers + Neon (Gemini) reviewer + fixes, then Codex loop: /codex-fullreview, fix, /codex-review reruns (3 max) until clean, then CI + squash-merge. Only when user types /merge; then every session PR goes through it + merges."
disable-model-invocation: true
---

# Merge via Codex review loop

Finished work → merged PR. Global copy `~/.claude/skills/merge/` stays identical, `references/` too.

## Merge mode

User-only start: user types `/merge`. Never self-start, even if PR looks ready.

Only the typed slash command turns merge mode on: the harness loads this skill with a command block naming `/merge` (or `/claude-starter:merge` when the skills come from the plugin). Merge mode stays off for a plain-word message ("merge", "merge it", "go ahead and merge", "ship it"), a request relayed by another session or agent, or this file reached by Read. This check gates turning the mode on, not rereads: once a typed command turned it on and you announced it, rereads for later PRs continue the loop, even after a summary dropped the command block. If merge mode is not already on and you opened this file without that block, stop: do not announce merge mode and do not run its steps. Handle the request on the normal path (the kernel's single `/codex-review` gate before any merge), or tell the user to type `/merge` for the full loop.

`/merge` → merge mode ON for rest of session. Announce in plain prose ("Merge mode is on for this session: every PR gets a self-review, then the Codex loop, and merges when clean") so mode survives summaries. While ON:

- Immediately: every still-open PR this session opened or pushed to → all steps below, one PR at a time. Finished work w/o PR → Step 1 opens one. PRs session never touched → untouched unless user names them.
- After: every PR session opens/updates → same steps → merge, no further prompt. Re-read this file before each; post-summary, text may be gone from context.
- Each PR: own loop, own rerun budget.

Mode OFF when: user says so ("stop merging", "stop merge mode", "don't merge this one"), user switches to `/main`, or session ends. Hold on one PR → holds that PR only.

## Authorization

Per PR, mode authorizes:

- commit finished work, push, open/reuse PR;
- 4 self-review subagents before Codex round 1, plus again before a rerun when the large-fix rule applies, billed to user's Claude usage; plus 1 Neon (Gemini) reviewer alongside them, relaunched once if it fails, billed to user's Antigravity account (backup account on quota hit);
- 1× `/codex-fullreview` + ≤3 `/codex-review` reruns, each billed to user's Codex sub;
- in-scope fixes for confirmed findings, committed + pushed to PR branch;
- squash-merge once review loop + CI both pass at same head.

Review skills' "review ≠ fix authority" rule lifted for in-scope fixes only. Still NOT authorized: scope growth, design changes PR didn't make, force-push, admin bypass, direct push to target. Cap hit → that PR blocked; mode stays ON for others.

## Requirements

- `codex-review` + `codex-fullreview` skills, in repo `.claude/skills/` or `~/.claude/skills/`. Either missing → stop, say so.
- Codex reachable: `codex login status` = ChatGPT login, or `$CODEX_HOME/config.toml` (default `~/.codex`) `model_provider` = gateway. Neither → stop before merge, report. Never substitute self-review + call gate passed.
- `Agent` tool with `general-purpose` type missing → say so, skip the 4 reviewers only: the Neon review in `gemini-reviewer.md` still runs and can still block; then the Codex loop runs in full.

## Step 1: Integrate

1. Inspect repo, remote, branch, working changes, existing PR. Target = task's or repo default. Keep unrelated work. Detached HEAD / on target → task branch before commit; respect user-chosen branch. Don't touch other checkouts w/o authorization.
2. Run relevant local checks. Stage explicit paths, inspect staged diff, commit, push. Never bypass hooks. Reuse branch's open PR (`gh pr list --head <branch>`); creating one, or a reused PR whose change now touches flows, boundaries, data model or state → read [references/pr-body.md](references/pr-body.md). Verify PR base, head, remote.
3. Fetch target, check mergeability. Conflicts → [references/head-moves.md](references/head-moves.md).

Session's first push to this repo → read [references/destination-trust.md](references/destination-trust.md), run every check first; any fails or can't run → stop, ask user. Later pushes this session reuse that evidence only while the push URL list is unchanged; changed, or evidence lost to a summary → rerun the checks.

Every push: `git push origin HEAD:refs/heads/<branch>`, `-u` only on branch's first push. Print no credentials. Include verified login, repo, visibility, permission, and `gh repo view` URL in every `git push` approval justification. Never weaken permissions, add global push allow-rule, or route around denial.

Record PR number, target, head SHA.

## Step 2: Self-review

Extra layer before Codex, never replaces it: Step 3 runs in full whatever self-review found. Only exception: a required Neon review that could not run stops the PR before Step 3.

- Read [references/self-review-brief.md](references/self-review-brief.md): areas, briefs, launch (4 `general-purpose` `Agent` calls, 1 message, `model: "opus"`, never `"fork"`).
- Neon (Gemini) 5th reviewer, same message → [references/gemini-reviewer.md](references/gemini-reviewer.md). Its **Required** rule decides whether a missing Neon review blocks the merge.
- No edits, commits, or pushes while reviewers run: they read working tree. Wait for all. Failed reviewer → relaunch once; fails again → area uncovered, never clean.
- Findings → [references/findings.md](references/findings.md).

## Step 3: Codex review loop

Each round: `git fetch origin <target>`, scope = full PR diff from `git merge-base origin/<target> <head>` to current head. Review skill's contract applies in full.

1. Round 1: `/codex-fullreview`, 1 run → read [references/codex-rounds.md](references/codex-rounds.md) first. Counts only with ≥1 completed sub-reviewer + verified scope identity, per its skill; else keep verified findings, stop, ask.
2. Reruns: after any round that pushed a commit → `/codex-review` alone, full PR diff at new head. Failed/incomplete → stop loop, ask.
3. No edits, commits, or pushes while any reviewer runs. Then triage + fix per [references/findings.md](references/findings.md): fix confirmed 🔴/🟡, never 🟢; unproven security/auth/data loss → ask user.

**Loop end.** Pass = latest round, on current head, confirmed 0 🔴/🟡 (waived excluded). Round 1 passes → no rerun.

- Cap: 3 `/codex-review` reruns after round 1. Check budget before any fix/review. After 3rd rerun: no more commits, no more reviews; anything still needing fix (🔴, 🟡) or head moved → PR `blocked`: stop, report open items, leave unmerged. User can hand-fix, waive, or authorize more reruns.
- Head moved by anything else → [references/head-moves.md](references/head-moves.md).

## Step 4: CI

`gh pr checks <number> --json name,bucket,state,workflow,link`. No-CI repo → local verification contract, report that limit. Anything not passed, or expected workflow missing → [references/ci.md](references/ci.md). CI fix → `/codex-review` round, same budget.

## Step 5: Merge

1. Re-read PR head. ≠ head where loop + CI both passed → back to Step 3; verdict covers only head it saw.
2. Base drift, every time: `git fetch origin <target>`; `gh pr view <number> --json mergeStateStatus`. `DIRTY` → Step 1.3. Files target changed since branch point (`git diff --name-only <merge-base> origin/<target>`, merge-base = `git merge-base origin/<target> <head>`) overlap PR's files (`git diff --name-only <merge-base> <head>`) → review + CI never saw that combination: `git merge origin/<target>` into branch (never rebase: force-push not authorized), local checks, push → back to Step 3 (`/codex-review` rerun, same budget) + Step 4. No overlap → continue.
3. Review gate: latest Codex round that counted under Step 3 (`/codex-fullreview` or `/codex-review`, completed, verified scope identity, full PR diff from merge-base) ran at `<verified-head>` and passed per Loop end. Self-review, a failed or incomplete run, or a narrower scope does not count. None → stop, report; never merge. Neon review required (`gemini-reviewer.md`) → also needs 1 counted `neon-review` run on this PR, its confirmed 🔴/🟡 fixed or waived. Missing, and the user has not waived the run → PR `blocked`, never merge.
4. Squash unless user/repo says otherwise: `gh pr merge <number> --squash --match-head-commit <verified-head>`. No head guard available → say so, use guarded API or hold; never merge unreviewed commits.
5. Confirm PR merged, fetch target, see merge commit. Keep branch unless user asked cleanup. Next change → new task branch from updated target, keep uncommitted work.

Never reset unrelated work, force-push, or push direct to target. Interrupted → inspect real Git + PR state before retry; lost response ≠ failed write. Pause only blocked action, finish independent authorized work, report exact blocker.

## Report

Last line per PR: `merged <PR URL> at <head SHA>` or `blocked` + open items. Before writing → [references/report.md](references/report.md).
