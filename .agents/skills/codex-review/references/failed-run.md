# Failed or stalled run

Mandatory read from Steps 3 and 4 of [../SKILL.md](../SKILL.md) when a run stalls, `result.json` has `ok: false`, the report is empty, or the source changed. The authorization lines (one automatic retry, never drop `--role`/`--model`, ask after a second failure) stay in SKILL.md Step 4.

## Stall

Log silence alone does not prove a stall. If the run stalls past the agreed timeout, kill only this run's process tree (pid in `$RUN/codex/pid`), preserve its partial output, and report the failed attempt; the runner's own `--timeout-min` does the same and sets `reason: timeout`. The one automatic retry described below then applies; any further run needs user agreement.

## Failed or incomplete

A failed `ok`, an empty report, or changed source means the review failed or is stale, not clean. Surface `errors` and `stderr.log` with secrets redacted. A successful process that could not inspect code or run required checks produced an incomplete review: keep useful findings but disclose missing coverage. Sandbox or network failures do not by themselves establish a code defect or a passing gate.

## Retry by reason

A failed run gets one automatic retry before you ask. The retry needs no further permission, runs in a new run directory with a new `--out`, and depends on the `reason` in `result.json`:

- `model_rejected`: never drop `--role` or `--model`. Without one the runner refuses, and a hand-built run would inherit the `model` in `~/.codex/config.toml`, which can be a different reviewer family (Astra, say) than the one requested. Run `codex debug models` and look for a newer Sol slug; the catalog can still list a retired id, so a listed slug is a candidate, not proof of availability. When the rejected id is the default pin and exactly one newer Sol appears, retry with `--model <id>` and tell the user the pin is stale. When the user chose the model, or no single newer Sol appears, skip the retry and ask which model to use; an explicit user model choice stays until the user changes it.
- `timeout`, `nonzero_exit`, `empty_report`, `review_not_finished`, `model_mismatch`, `sandbox_mismatch`, `effort_mismatch`: retry the same command once with a new `--out`.
- Changed source: no retry. The reviewed content moved, so report the run as stale.

If the retry fails too, stop, report both attempts with their `reason` and errors, and ask. Attribute the result to `observed.model`, or state that resolution remains unverified.
