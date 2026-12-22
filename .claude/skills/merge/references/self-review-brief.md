# Self-review areas + reviewer brief (Step 2)

Goal: find + fix what Codex would find, so Codex rounds come back clean more often. Self-review costs no Codex budget. Doesn't count as a Codex round.

## Areas

Split change into 4 areas from what PR + session actually involve. Each area = distinct code paths or concerns, little overlap. Examples:

- crawler/CLI: fetching + IO; parsing; rule logic; comparison/diff output + docs.
- UI: behavior; states + edge cases; accessibility + layout; docs + tests.
- docs/skill-only PR: changed files or contracts a reviewer can check against the rest of the repo, grouped into 4.

More files or concerns than 4 → group them. Fewer distinct areas than 4 (tiny PR) → split whole diff by lens instead: false success; common real inputs; error + edge paths; docs vs code.

## Launch settings

4 `Agent` calls, 1 message, run in parallel. `subagent_type: "general-purpose"` on every call, never `"fork"` (fork inherits this conversation → reviewer shares author's reasoning, no longer fresh). `model: "opus"` on every call (latest Opus; overrides session model and `CLAUDE_CODE_SUBAGENT_MODEL`, so Fable or Sonnet session still gets Opus reviewers; user's pick, kernel's omit-`model` default doesn't apply here), no `isolation` (worktree isolation breaks rtk git calls).

## Relaunch

Reviewer errors, returns nothing, or report cut off → relaunch that area once, same Launch settings; fails again → area uncovered: say so in report, never count it as clean.

## Brief

Each brief standalone, reviewer has no session context:

- scope: repo path, base = `git merge-base origin/<target> <head>` SHA (not `origin/<target>` tip: once target moves, two-dot diff from tip shows target's new commits as PR reverts), head SHA, `git diff <base>..<head>` as the diff;
- files to read + area to cover; other 3 areas named, running in parallel, so it stays in its own;
- browser work (if any): own Chrome via repo's `launchPlacedChrome()` or `--window-position=-2400,-2400`, `--mute-audio`; never shared `mcp__playwright-iso__*` tools (one browser per session, other reviewers run at same time);
- bug classes in priority order: false success (reports pass/clean/done when it isn't), then wrong results on common real inputs, then crashes;
- PR's goal in 1-2 sentences + scope rule: finding only on another path, a rare input, a small perf cost, or extra compatibility = 🟢 unless it breaks the goal (security, auth, data loss keep impact severity); code, tests, guards or options the goal doesn't need = 🟢 finding, fix = smaller version;
- what earlier rounds already fixed (this session's fix commits + findings), so it hunts new bugs;
- rules: reproduce every bug before reporting it; fixtures + scratch only under `.tmp/selfreview/<area>/`; never edit repo files, never commit, never push;
- return: confirmed findings, each w/ severity (🔴/🟡/🟢), file:line, reproduction per `codex-review` Step 5 (command + observed vs expected; can't run → exact lines + the input that reaches them; for skill/doc text, quoted contradiction or broken stated rule), suggested fix; nothing else, except unproven security/auth/data-loss concerns in a separate list.
