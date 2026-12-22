---
name: astra-fullreview
description: "Full multi-agent Codex review on newest Astra (codex-run role astra, medium). Same lifecycle as codex-fullreview. Use: /astra-fullreview, 'full Astra review with sub-reviewers'."
disable-model-invocation: true
---

# Astra full review

Follow [codex-fullreview](../codex-fullreview/SKILL.md) and its launch examples, including the trusted runner and Manager skill selected in Step 1. If no trusted Manager skill is available, stop and point to `astra-review`. Use the Astra defaults below.

| Setting | Astra default |
|---|---|
| Runner role | `--role astra` (model and effort from `.claude/scripts/codex-run/models.json` `roles.astra`), for the Manager and every sub-reviewer |
| Effort | role default (`medium`), regardless of diff size; the prompt says `reasoning_effort medium` |
| Run directory | `RUN=$(mktemp -d "$PWD/.tmp/astra-fullreview-XXXXXXXX")`, runner `--out "$RUN/codex"` |

The commands are codex-fullreview's `references/launch-prompts.md` with three swaps:

- `MODEL=$(node -p "JSON.parse(require('fs').readFileSync(process.argv[1],'utf8')).roles.astra.model" "$(dirname "$RUNNER")/models.json")`
- `--role astra` in place of `--role sol`, and `--label astra-fullreview`
- prompt text `reasoning_effort medium` in place of `reasoning_effort high`

Skip the newest-Sol check in `codex-fullreview` Step 1; this entrypoint never swaps Astra for Sol. Check for a newer Astra instead: when `codex debug models` lists an Astra slug newer than `roles.astra.model`, run with `--role astra --model <newer id>` (the role keeps effort medium) and the same id in the prompt, and tell the user the pin is stale. Update `models.json` only with the user's OK. Honor an explicit user model choice: keep `--role astra --model <id>`; add `--effort` only when the user picks one (same values in the prompt). A model id in `models.json` is not proof of availability. `$ARGUMENTS` carries scope as in `codex-fullreview`.

Commit and uncommitted prompts, the root-commit base, the file-named skill invocation, the session-file checks for skill load and spawned children, verified scope and completion checks, and attribution follow `codex-fullreview`. Zero spawned children is reported as "no sub-reviewers ran", never hidden.

Distinct prefixes do not prevent collisions between two Astra invocations; every run directory must still be new.

If Astra is unavailable, report that outcome. Do not silently inherit another model or attribute a fallback to Astra. `reason: model_rejected` is reported, never retried on another model. Any other failed `reason` gets the one automatic retry from `codex-fullreview` in a new run directory; changed source gets none. Attribute the result to the `result.json` `observed` model/effort, or explicitly mark model resolution unverified. Keep lifecycle fixes in `codex-fullreview` rather than forking them here.
