# Codex rounds (Step 3), full rules

Each round: `git fetch origin <target>`, scope = full PR branch diff from `git merge-base origin/<target> <head>` to current head SHA. Each review skill's contract applies in full: preflight, background launch, own run dir, its 1 auto-retry, verify every finding.

**Round 1: `/codex-fullreview`.** 1 run, full PR diff. Counts only when its skill's evidence verifies the skill read and ≥1 sub-reviewer that completed (returned a final report), not just started. 0 completed = Manager alone = single-context, not full review. Completion unverified, plain-prompt attribution, fails after retry, or lacks verified scope identity (per its skill) → doesn't count: keep verified findings, stop, ask.

**Reruns: `/codex-review`.** After any round that pushed a commit → `/codex-review` alone, full PR diff at new head, not just fix delta. Same rule: failed/incomplete → stop loop, ask.
