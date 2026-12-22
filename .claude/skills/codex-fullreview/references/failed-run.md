# codex-fullreview: slow, stalled or failed run

Mandatory read from Steps 3 and 4 of [../SKILL.md](../SKILL.md) when progress looks stalled, `result.json` has `ok: false`, the report is missing or empty, or the source changed. The authorization lines (one automatic retry, never drop `--role`/`--model`, ask after a second failure) stay in SKILL.md Step 4.

## Monitoring and stalls

Timeout: `--timeout-min 60` (multi-agent runs take far longer than `codex-review`; the runner default of 30 is too short). On timeout the runner kills the Codex process tree and reports reason `timeout`.

Monitor the task-owned process with bounded waits. `status.json` `events` can stall while sub-reviewers work; their session files (Step 4) growing under `${CODEX_HOME:-~/.codex}/sessions` is progress. Record observed status, elapsed time, and the timeout; if stalled, terminate only this run's process tree (pid in `$RUN/codex/pid`), preserve its partial output, and report the failed attempt. The one automatic retry described below then applies; any further run needs user agreement.

## Failed or incomplete

Nonzero exit, missing/empty report, or changed source means the review is failed or stale, not clean. Surface the relevant error with secrets redacted. A successful process that could not inspect code or run required checks has an incomplete review: retain useful findings but disclose missing coverage. The read-only sandbox applies to the Manager and its sub-reviewers; a check that needs writes, installs, or network is unavailable, not passed. Sandbox or network failures do not by themselves establish a code defect or a passing gate.

## Retry by reason

A failed run gets one automatic retry before you ask. Failed means `result.json` has `ok: false`, or you killed a stalled run. The retry needs no further permission, runs in a new run directory, and depends on the `result.json` `reason`:

- `model_rejected`: never drop `--role`/`--model`. The runner refuses a run without one, so it never inherits the `model` in `config.toml`, which can be a different reviewer family (Astra, say). Run `codex debug models` and look for a newer Sol slug; the catalog can still list a retired id, so a listed slug is a candidate, not proof of availability. When the rejected id is the `roles.sol` pin and exactly one newer Sol appears, retry with `--model <new id> --effort <same effort>`, put the same id in the prompt's sub-reviewer `model`, and tell the user the pin is stale. Update `models.json` only with the user's OK. When the user chose the model, or no single newer Sol appears, skip the retry and ask which model to use; an explicit user model choice stays until the user changes it.
- `model_mismatch` / `sandbox_mismatch`: the run did not use the requested settings. Retry unchanged once; if the same happens again, stop, report observed against requested, and never accept it as the requested reviewer.
- `timeout`, `nonzero_exit`, `empty_report`, or a stall you killed: retry the same command unchanged with a new `--out`.
- Changed source: no retry. The reviewed content moved, so report the run as stale.

If the retry fails too, stop, report both attempts with their `reason` and `errors` (secrets redacted), and ask. Attribute the result to `result.json` `observed.model`, or state that resolution remains unverified.
