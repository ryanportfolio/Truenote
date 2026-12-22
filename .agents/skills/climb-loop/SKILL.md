---
name: climb-loop
description: "Hill-climb a target round after round: Opus, Sol and Astra rank our UI blind against named reference apps (none → redesign-concepts, build the pick, climb past our own versions) until most judges rank ours first, or a scripted eval climbs to perfect. Use: 'make our UI beat <app>', 'climb our UI without a reference', 'hill climb this'."
---

# Climb loop for Codex

Give the agent a hill it can measure → it climbs. Two hills:

- **Scripted hill** (prefer): program emits a number → push it up. Section 7.
- **Judged hill**: no program can measure it (UI taste) → council of three models ranks captures. Sections 1–6. No reference product → section 8.

Neighbors: `$wow-loop` = written quality contract, binary checks, own critics. `$perf-loop` = speed/size targets. This skill = beat named rivals or our own best version, judged by Opus + Sol + Astra, or an eval mined from history.

Invocation input: target (app, screens or eval) plus optional references and round cap. References are optional. Discussing or editing this skill does not start it.

## Stop rules (read first)

- Agree a round cap and a usage budget with the user before the first judge call or eval run; baseline, confirmation and scripted eval runs all count against them. When the round cap or the agreed usage budget is reached, stop, report, and ask the user before any further judge call. Never raise the cap or the budget yourself.
- Before starting, state seat count × planned rounds; every judge call bills the user's subscriptions.
- Judges must not edit anything. Codex judges run through the runner with `--sandbox read-only` (checked in the rollout). The Opus judge runs with `--tools "Read"`, `--restricted` and `--permission-mode plan`, and its brief forbids edits.
- Never tell a judge the target, gate, round number, prior ranks, builder notes or which letter is ours.
- Never weaken a check, edit an eval case, or drop a reference to get a pass.
- If the Opus seat preflight fails or Opus stops mid-loop, say so and ask the user before continuing with Sol and Astra only. A council without Opus shares this session's vendor; report its gate as "Sol + Astra only" and never call it cross-vendor.
- Reference-product captures stay local in the screenshot folder. Never commit them to the repository.

## Why rank, not score

Absolute 1–10 scores drift. Observed in the source run: in-thread judge called a change 6.5 → 9 while a fresh judge with rival screenshots called it 7 → 7.4; rival screenshots never changed, yet one rival rose 8.3 → 9.1 and the other about 8.6 → 9.0. Speaker's general claim, not shown in the run: one model gives the same screenshot different scores on repeat. Speaker's suspicion, unverified: judges who knew the target scored higher. So: each judge ranks ours against frozen reference captures, per category, blind. References never change → drift = any change in the order of references among themselves (ours removed) between rounds; logged as judge noise. A reference dropping a tier because ours passed it is not drift.

## 1. Council

| Seat | Runs through | Model | Effort |
|---|---|---|---|
| Opus | `claude -p` child process, Claude subscription | `opus` alias | `high` |
| Sol | runner `codex-run.mjs` child process (plain exec, no `--review`), `--role sol` | newest Sol pin in `models.json` | `high` (role default) |
| Astra | runner `codex-run.mjs` child process (plain exec), `--role astra` | newest Astra pin in `models.json` | `medium` (role default) |

From Codex, Sol and Astra share this session's vendor; each child is still a fresh context. Opus is the only cross-vendor seat. Report says so. User names other models → honor, record (Codex seat: `--model <id>`, plus `--effort` if given).

Launch Codex seats only through the runner `node "$RUNNER"`, run from the repo root; resolve `$RUNNER` first per `references/codex-judge.md` (Runner lookup). Never hand-build a `codex exec` line. Model pins live only in `models.json` next to the runner in use (`roles.sol`, `roles.astra`); never write model ids into this skill. `codex debug models` lists a newer Sol or Astra than its pin → tell the user the pin is stale; update `models.json` only with the user's OK.

Preflight, no inference:

- `node "$RUNNER" --preflight` → JSON {cli, login, chatgptLogin, gatewayProvider, ready, roles}. `ready` false (exit 1) → stop before inference and ask the user to log in.
- `cli` not 0.171.0 → flag check in `references/codex-judge.md` before launch.
- Opus seat: run the fail-closed preflight from `$claude-review` section 1 (subscription route proven), and run every Opus judge call in the same child environment it defines (inherited provider and model variables removed). Stop the Opus seat if any check fails. Never accept or enable paid credits for the user.
- Do not probe models by spending usage.

**Judge folder.** Per seat per call, make a new empty folder outside the repository (`JUDGE=$(mktemp -d "${TMPDIR:-/tmp}/judge-XXXXXXXX")`; on Windows a GUID-named folder under `%TEMP%`). Copy in the filled brief and that seat's captures renamed `<letter>-<view>.png` under that seat's shuffle. Judges see only this folder: no repo, no project name, no slug in any path. Results go to `$RUN` = `.tmp/climb-loop/<slug>/round-<n>/<seat>/` (extra calls `$RUN/call-<k>/`): the Codex runner writes there directly through `--out`; Opus results move there after the call. User-level instructions still load in each child. Codex children still load the user's `config.toml` (runner adds per-run `-c` overrides only, never edits it); runner turns off user hooks, plugins/apps and user MCP servers per run. Record all of these as blinding limits.

Commands below are POSIX. PowerShell does not support `<` input redirection: on native Windows, give Codex seats the brief through the runner's `--prompt-file`, and launch the Opus seat through a Node launcher that writes the brief to the spawned child's stdin (as `$opus-fullreview` does) and redirects its output to the judge folder. Launch every judge in the background (a foreground call can die at 10 minutes) and poll.

Codex judge call: read `references/codex-judge.md` before the first one (runner command, path rules, `--out` layout, polling, result files, `model_rejected` handling). It persists the run (no `--ephemeral`) so the runner verifies model, effort and sandbox from the rollout; never pass `--keep-hooks`, `--keep-plugins` or `--keep-mcp` to a judge.

Opus judge call, in the preflight's child environment. Runs from the judge folder: `--restricted` confines file tools to working directories, so the captures must sit there. Brief lists images as paths inside `$JUDGE`:

```bash
cd "$JUDGE" && claude -p --model opus --effort high \
  --permission-mode plan --permission-prompts none --restricted \
  --tools "Read" --disable-slash-commands --strict-mcp-config \
  --no-session-persistence --no-chrome --output-format json \
  < brief.md > result.json 2> opus.log
```

Judge JSON = `result.json` `.result` text; `is_error` must be false. Attribute the model from `modelUsage`; if absent, mark the seat "requested opus, resolution unverified". A billing prompt or plan-limit message stops the Opus seat.

**Valid result.** Codex seat: runner exit 0 and `$RUN/codex/result.json` `ok: true` (any `reason` → invalid); parse `$RUN/codex/output.json`. Opus seat: exit 0 and `is_error` false (above). Same parse for every seat: strip one surrounding code fence, `JSON.parse`, check every key and type in the schema, nested ones included (Codex enforces the schema; Opus does not, so check it), match category names trimmed and case-insensitive. Then completeness: every contracted category exactly once; in each ranking every expected letter exactly once, no other letters, no empty tier; defect labels only expected letters; `unreadable_images` empty. A non-empty `caveat` never invalidates a result; report caveats with the tiers. Top tier = `ranking[0]`. A result that fails any of these is invalid for the round and is never counted toward a pass. Other failures: report once, ask before a retry; never swap model or effort silently.

## 2. Contract (once, then frozen)

Write `.tmp/climb-loop/<slug>/contract.md`:

- **References**: 2+ products ours must beat, named by user. If the user named none, offer the section 8 options and wait for a pick before capturing.
- **Views**: viewport and zoom identical for ours and every reference; theme (light and dark) matched where each product offers it. Ours uses one fixed data fixture, and the same route and screen state for a view at every viewport. Record every theme, data or item difference with the references in `contract.md`; the brief tells judges not to rank on them. Name each view.
- **Categories** (edit per product): hierarchy, typography, color and contrast, spacing and density, consistency (labels, radius, icons across surfaces), affordance (controls read as controls), iconography, states (status visible in the captures; focus, hover, empty or error only where a named view captures them). Measured contrast is the scripted floor's job, not the judges'. Every category must be judgeable from the views for every letter: the orchestrator checks this at contract time and drops or narrows any category that fails (example: overlay styling when a reference shows no overlays), recording the decision in `contract.md`.
- **Seat counts a category**: one valid result from that seat with ours in `ranking[0]` of that category. Ties allowed, but a `ranking[0]` that holds every letter never counts.
- **Category passes** in a round: more than half the seats admitted that round count it (1 of 1, 2 of 2, 2 of 3).
- **Round passes**: every category passes.
- **Gate**: a round passes with every council seat admitted, then a confirmation round (section 4) passes on the same commit. Both need a valid result from every council seat; an invalid one fails the round unless the user OKs a retry. Council = Opus, Sol, Astra, or Sol + Astra only after the user agreed to continue without Opus.
- **Strict gate** (user's choice at contract time, recorded): every admitted seat counts every category, ours alone in `ranking[0]` (no ties); replaces Category passes, gate and confirmation unchanged. Rarely reachable: a live-run seat, rerun on identical captures and brief, moved ours' tier in 2 of 10 categories. The gate is chosen once and never loosened mid-run to get a pass.
- **Scripted floor**, after every edit, no judge call: axe-core clean on each view, WCAG AA contrast on text tokens, zero console errors, views outside the edit pixel-stable. If a gating floor check fails, do not run a judge round.
- User names a numeric bar ("9/10") → record it in `state.json` only, translate to the default gate above. A lower bar may relax the gate (top two tiers, fewer categories) only after the user confirms which.

Capture rig: headed Chrome on the real GPU via `launchPlacedChrome()` (`scripts/lib/launch-chrome.mjs`), never headless, never minimized, audio muted. Each parallel agent launches its own instance; an MCP browser server is shared by the whole session, one driver at a time. Captures go to the screenshot folder the user's instructions name, else `.tmp/climb-loop/<slug>/captures/`. Reference captures taken once in round 0, reused unchanged. Browser launches and the local server need process and network approval; without a browser, say the judged hill cannot run rather than judging from code.

## 3. Judge brief

Template: [references/judge-brief.md](references/judge-brief.md). Per seat per round: reshuffle letter mapping; keep mapping in `state.json`, never in the judge folder.

Blinding limits → record in `contract.md`: recognizable rival chrome, product names or badges in ours ("Demo"), theme differences. Where ours' fixture allows, hide its name and badges in captures.

Brief version: `state.json` records the version each round used. Any mid-run change to the brief's wording (per-round letter, order and path fills excluded), the categories or the schema → new version; changing categories mid-run needs the user's OK as a contract amendment. Admitted seats rerun the baseline (latest baseline captures) under the new version (counts toward cap and budget), then the noise check reruns on them. A new version voids any pending confirmation round and the passed round it would confirm: a round must pass under the new version before its confirmation round. Never compare tiers, gains or drift across versions.

Output: [references/rank.schema.json](references/rank.schema.json). Ranking as tiers, best first; reason; up to 3 defects per letter (view, element, problem, measurable fix). Orchestrator maps letter → ours, keeps ours' defects, keeps rival defects only as rationale.

## 4. Loop

1. **Round 0 (baseline)**: capture all, every council seat judges untouched UI. Record start tiers. Then the **noise check**, one extra call inside round 0 (adds no round; counts toward budget): rerun the first seat in admission order on the round-0 captures, same brief version. Every extra call of a seat in a round gets its own shuffle, judge folder, `$RUN/call-<k>/` and `state.json` mapping. Invalid rerun → report noise not measured. A category moved when the count of letters ranked strictly above ours changed, or whether the seat counts it (section 2, gate in force) flipped; record both. 2+ moved → state it in the report, claim no gain before a passed confirmation round, and offer the user N calls per seat per round: N odd, 3 or more, the first call included. Spend per round grows N-fold: restate seat calls × rounds and agree the budget again. A seat then counts a category when more than half its N calls count it; any invalid call makes the seat's result invalid for the round.
2. **Staged admission** (cost): only Sol judges until every category is counted by at least one admitted seat; then Opus joins; when that holds again with Sol and Opus, Astra joins. Without Opus: Sol, then Astra. Default order is the source run's (Astra in its third seat); user may reorder. The round right after an admission runs on the same commit with no build, and counts toward cap and budget. Meeting that bar while a seat is still waiting only admits the next seat; it never meets the gate.
3. **Build**: one writer, isolated worktree per `AGENTS.md`. Commit each build before the next round; judges only ever see a clean tree at a recorded commit. Before fixing, the builder checks each of ours' cited defects against the DOM or computed styles: measured values replace judge estimates; a defect with no DOM or style value (icon metaphor, hierarchy) is checked against ours' capture instead; one that does not reproduce is dropped and logged; one caused by fixture, demo data or the capture rig goes on the rig and fixture fix list in `state.json`, never into product code. Show the list to the user each round; applying an item needs the user's OK, then re-capture baseline and ours under the new rig or fixture as a new brief version. Fix the confirmed defects ordered by seats citing them, then category where ours ranks lowest. Scripted floor after each edit.
4. **Next round**: new captures of ours, new shuffle, new judge folders, fresh judge processes. Never resume a judge session.
5. **Confirmation round**: after a round that passes with every council seat admitted, run one more round on the same commit with no build in between: new shuffle, new judge folders, fresh judges. Passes → gate met. Fails → back to step 3.
6. **Ratchet**: gate met and change is mergeable → open PR per `AGENTS.md` (its review gate applies). Further climbing (stricter gate, more references, more views) goes on a stacked branch in a new worktree; the mergeable PR stays intact.
7. **User taste** ("too grayscale"): append a named, versioned contract amendment; builder gets it, judges never see it as a goal.
8. Save `state.json` (round, seats admitted, mapping, tiers, caveats, brief version, commit, spend, rig and fixture fix list) after every round.

If two build rounds in a row bring no tier gain in any category, stop, write one sentence on the assumption both rounds shared, and test it before another round. Confirmation rounds do not count toward this; a new brief version restarts the count.

## 5. Report

- PR body (normal prose): history table rounds × seat × category, ours' tier, brief version per round; drift row: changes in reference-only order, ours removed (expected none); noise check result (categories moved on the rerun); gate used (default or strict); caveats seats raised; rig and fixture fix list.
- Per shipped change: annotated before/after (arrow + one line) so the user can see subtle diffs.
- Attribution: seats that ran, observed model/effort per seat (or requested, resolution unverified), rounds where a seat sat out and why (staged, quota, failure), blinding limits, total judge calls.

## 6. Resume

`state.json` exists for `<slug>` → reload contract, mapping history, last commit, brief version, spend, admitted seats, fix list and any pending confirmation round (voided by a new brief version, section 3, or a commit change). Brief template or schema changed since → new brief version (section 3). Commit changed since last round → re-capture ours, rerun admitted seats before building more.

## 7. Scripted climb

Fuzzy problem → eval → climb (skill descriptions, kernel size, MCP or tool text, prompt behavior). Steps: [references/scripted-climb.md](references/scripted-climb.md). No council; the project's normal PR review still applies.

## 8. No reference

User names no rival → suggest this path. Before any image generation or judge call, wait for the user's go, and agree the round cap and usage budget in that same exchange. The go states the concept count (default 10 image calls, plus retries); that spend counts against the budget and goes into `state.json` spend.

1. **Redesign first.** Run `$redesign-concepts` on the current UI through `synthesis.md` only. Skip its build-work and contract-amendment paragraph: the climb contract stays frozen, and step 4 builds. A picked concept that needs data or backend the product lacks → user chooses: build that first, or drop it. Never fake its data.
2. **Views.** Set contract views after the pick: screens and states in both the current UI and `synthesis.md`. A state the pick removes gets its replacement under the same view name, written in `contract.md`.
3. **Baseline.** Capture current UI under those views and the section 2 rig, before any build. Frozen for the whole climb. Reuse `$redesign-concepts` captures only if they match the views and rig exactly and were taken at the baseline commit.
4. **Build the picked concept(s).** One writer, own commit, scripted floor. Pass the builder `synthesis.md` and the picked concept images by absolute path. That commit = first champion.
5. **Self climb** from it, below.

User declines the redesign, or it cannot run (no Codex login or image tool) → say so, offer self climb from current UI (champion = baseline). User names or supplies references later (products, screenshots) → sections 1–6 instead.

Concept images are builder targets only. Never give one to a judge as a letter: judges would rank render style (mockup vs live capture), not the design.

Self climb keeps sections 1–6 except where [references/self-climb.md](references/self-climb.md) says otherwise (letters, beats, short-circuit, champion, regression, plateau gate, taste, state, report). Read it before round 1.

Source: Theo, "Agents Sucked At UI (Until Today)", 2026-11-03, https://www.youtube.com/watch?v=xq0eB8vxeqk. Figures above are that one run's, not benchmarks.
