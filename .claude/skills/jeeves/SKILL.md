---
name: jeeves
description: "Run /jeeves explicitly for seven fresh answers from Claude, Codex, and Gemini. Compare a question or proposed plan, verify claims, and suggest cuts and fixes."
disable-model-invocation: true
---

# Jeeves

Run once on explicit `/jeeves`, or when a skill the user explicitly invoked authorizes one run. Uses two native Claude Max seats, three Codex seats, and two signed-in Antigravity seats. A retry, an extra seat, or starting with fewer than seven needs approval. Never substitute a model or change accounts. Stop if a vendor requests paid credits.

## Set the question

Argument = user's question. No argument = most recent plan or recommendation. Ask one short question if the target is unclear. Freeze one `brief.md` in a fresh system-temp folder outside the checkout.

Include the question or plan, the user's constraints, settled decisions and checked facts with sources, and paths or excerpts needed to check claims. Leave out your verdict and earlier reviewers' answers. Strip credentials and sensitive values before sending any brief to the three vendors. If the exact value matters, stop and ask.

Tell seats to work independently, read only the named scope, and avoid secrets, transcripts and other seats' files. No edits, subagents, account changes or outside actions. Ask for model ID on the first line (or `unknown`), a direct answer, load-bearing assumptions, verified evidence and its limits, and what would change the answer. For a plan ask for keep, refine or replace, a materially different alternative if one exists, and the cheapest test that distinguishes them.

## Launch

Use the repository's Node runner. Run preflight from the checkout root. It checks installed Codex, Claude and Antigravity without inference and prints the roster. Verify the Codex pins are present in the active CLI catalog when the catalog is exposed. No model probes.

```sh
node .claude/scripts/jeeves/jeeves-run.mjs --dir "<checkout>" --preflight
node .claude/scripts/jeeves/jeeves-run.mjs --dir "<checkout>" --run "<temp folder>"
```

- Tell user the seven models, efforts and scope before launch. Claude uses Fable 5.2 high and Opus 5.6 medium through native Max. Codex uses `sol`, `sol-prev` and `astra` from `.claude/scripts/codex-run/models.json`. Gemini uses Neon high and xhigh. No plan-mode launcher.
- Snapshot HEAD, staged and unstaged diff, and untracked input hashes before and after. Hash scoped files outside Git too. Investigate changes without resetting anything.
- Start the runner in one background Bash call and collect its completion notification. All seats start together. Codex has a 60-minute cap. Read finished answers while others run. For a stalled Claude or Neon seat, report its logged PID and ask whether to stop just that process. Keep completed answers. Exit 1 can mean a partial result. Check `seats.json` and redacted per-seat errors.
- Claude has file-read tools only. Codex uses its read-only sandbox. Antigravity allows file reads and denies commands, writes, network and MCP through session settings. The brief limits review scope. No claims of enforced path confinement.
- If a seat is unavailable before launch, name it. After approval, pass `--only <seat,...>` with the chosen seats. Same flag for an approved retry in a fresh folder with the original brief.

## Check and report

Read Claude and Neon answers from `<seat>.md`. Claude success requires exact first-party model evidence in the event stream. For Codex, read `<seat>/last.md` and `result.json`. Use observed model, effort and usage from the runner when present. Neon launch slug proves the request. Model identity is self-reported or unverified. Exclude contradictory model IDs, errors, refusals and empty or incomplete answers from comparison. Report all seven outcomes. Fewer than two substantive answers means no comparison.

Verify every claim the recommendation depends on against primary evidence. Group claims by agreement, disagreement or a single source. Silence gives no vote. A repeated assumption still needs proof. Resolve factual splits by checking the evidence, predictions by naming a test, and preferences by naming the tradeoff. Keep unchecked claims open. Flag if every substantive answer came from one vendor.

Write `report.md` in the run folder. Include your answer, live assumptions, splits and deciding evidence, worthwhile alternatives, per-seat status, and before/after check. Give a numbered list of recommended changes with one plain reason each. For a document or skill, look for stale or duplicate text to cut first. Add a rule only if it fixes a concrete gap. Say what to skip. Ask before applying any picks.
