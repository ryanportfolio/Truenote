# Findings: triage + fixing (Steps 2-3)

## Triage

After a round (Codex or Step 2 self-review) finishes. No edits while review runs: reviewers read working tree too, mid-review fix changes what they see. Session verifies each reported finding itself (Gemini's too) (rerun reproduction or read code); reviewer's word ≠ proof. Then:

- Confirmed (reproduced, caused by this PR, per `codex-review` Step 5), in scope → re-grade by scope rule (**Scope** below); 🔴/🟡 → fix at cause.
- Unproven (no repro) → count only, no fix; security/auth/data loss → list as unproven, ask user.
- Confirmed 🟢 → never fixed in loop: 1 `won't fix` line in PR body, no follow-up task, never triggers rerun.
- Refuted → drop, list under "checked and fine".
- Fix needs user decision (behavior change, tradeoff, scope growth) → ask. User may waive; record waiver.

## Fixing

**Scope.** Re-grade each confirmed finding by Step 2's scope rule ([self-review-brief.md](self-review-brief.md), brief), whatever label reviewer gave. Prefer fix that deletes or narrows code over new guard, option, cache or helper. Before each push: `git diff --shortstat <merge-base> HEAD` vs before the round; diff grew more than its 🔴/🟡 fixes need → cut first.

**Churn check, before each fix commit.** Ask yourself, either one = churn: does this fix rewrite lines an earlier round's fix already changed (sooner on a small PR, under ~100 changed lines)? Did 2 rounds in a row find new problems in this area? Churn → stop polishing that area. Fix there only a reproduced 🔴/🟡, smallest form (cut back before adding); rest → `won't fix` line. Decide yourself, don't ask user; note it in report.

Fix at cause, run relevant local checks, round's fixes = 1 commit naming findings, push. Leave unrelated work alone. Step 2: all self-review fixes = 1 commit naming findings; rerun relevant existing local checks for each fix, push. Record head SHA → next Codex round reviews it (round 1, or the rerun a mid-loop self-review precedes). 0 confirmed → no commit, go to that round.

**Self-check before each rerun.** Codex round found something → after fixing, before push: session itself checks for related cases of same bug kind (same input class, same pattern, same missing guard), only in files this PR changed and only the same demonstrated failure. Each one found goes through Triage like any finding (reproduced, 🔴/🟡); one this PR didn't cause still gets fixed when the fix is small, else 1 report line for user; fixes go in same commit. Goal: rerun doesn't find the sibling of a bug just fixed. Full 4-reviewer self-review (Step 2) only before round 1, plus again before a rerun when fixes are large (new module or code path, rewrite of a core function, or fix delta bigger than the original change in that area). Then: commit round's fixes locally, no push; run Step 2 on that head so reviewers see the fixes; its fixes = 2nd commit; push both together. Rerun budget unchanged.
