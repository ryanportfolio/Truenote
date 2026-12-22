# Opus full review: proxy route details

Read this file when `SKILL.md` Step 1 selects the **Default proxy route** (the owner's personal local Max-pool proxy launcher, installed outside this repository, that pools verified Claude Max accounts). Everything here applies to the proxy route only; the direct native-login route needs none of it.

## Preflight

Run `node "<home>/.codex/skills/opus-review/scripts/preflight.mjs"` in the `SKILL.md` Step 1 child environment, and launch in it too. Require `ok: true` and `priority_ready: true` with CLI `version`, exact Opus model availability, active verified Max subscriptions, `extra_usage` explicitly disabled, at least one account with weekly quota remaining, and no provider/model/effort override left in that environment. Never print account identifiers, emails, or tokens from `preflight.mjs` or `evidence.json`. If `preflight.mjs` returns `ok: false` (proxy stopped/uninstalled, pool exhausted, `extra_usage` enabled/unknown, or override present) or `priority_ready: false` (launching would invoke the proxy priority-refresh script and mutate shared proxy config), stop and report; never fall back to direct native login unless the user explicitly asks.

## Model

The Manager and every sub-reviewer run on the verified Opus model `preflight.mjs` returns, pinned at `high` effort by `run-fullreview.mjs`. The launcher accepts no model or effort override flags; if the user requests a different model or effort, stop and ask, switching to direct login only on the user's explicit answer. In the Manager prompt, substitute `<agent-model-clause>` with `omitting the model parameter so each reviewer inherits the Manager's pinned Opus model` (the Claude CLI `Agent` tool accepts only short aliases like `opus`, not full model IDs).

## Output directory

Besides `$RUN`, create a separate fresh, short output directory (`$OUT`) **outside** the reviewed workspace under the OS temp folder (for example `<OS temp>/opus-fullreview-<short-id>`) so workspace-rooted `Glob`/`Grep` calls cannot accidentally discover `claude-config/` (live transcripts, `.claude.json`, and `sessions/*.key`) and paths stay well under Windows' 260-character limit (OS-level read isolation still relies on the Step 1 trust gate). Record `$OUT`, `preflight.mjs` `ok`, and the verified Opus model ID in the manifest.

## Launcher compatibility gate

The launcher lives outside this repository, so check what it actually passes before launch; `claude -p --help` only proves the CLI supports the flags. Read the `claude` command that `run-fullreview.mjs`'s helper (`proxy-fullreview.py`) builds, and the code path it runs after preflight. Launch only when all of these hold; otherwise stop and report the launcher as incompatible, never fall back to direct native login unless the user explicitly asks:

- The command uses the same read-only flags as the direct launch in `SKILL.md`: `--permission-mode bypassPermissions --safe-mode --setting-sources= --permission-prompts none --tools "Read,Glob,Grep,Agent" --disable-slash-commands --strict-mcp-config --no-chrome --output-format json`. `--permission-mode plan` blocks the `general-purpose` sub-reviewers, `--restricted` refuses `bypassPermissions`, and a shell tool breaks the read-only rule.
- After preflight, the launcher stops when the selected account's priority is no longer ready instead of refreshing it (for example, no `prepare(refresh_priority=True)` on the launch path). A refresh after preflight changes shared proxy configuration before the evidence fingerprint is taken.
- The helper sets `CLAUDE_CODE_PRINT_BG_WAIT_CEILING_MS=0`, `CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC=1`, an isolated `CLAUDE_CONFIG_DIR="$OUT/claude-config"`, and a local relay that rejects requests for any model other than the verified Opus model. It accepts no model or effort override flags.

## Launch

Pass absolute paths for `--repo`, `--prompt-file`, and the out-of-workspace `--output-dir` `$OUT`, so `attempt.json`, `evidence.json`, `result.json`, `run.log`, `report.md`, and isolated `claude-config/` stay outside the workspace:

```bash
node "<home>/.codex/skills/opus-fullreview/scripts/run-fullreview.mjs" \
  --repo "<absolute workspace>" \
  --prompt-file "$RUN/prompt.txt" \
  --output-dir "$OUT" \
  --session-id "$SESSION"
```

This is POSIX syntax; do not paste it into PowerShell. On Windows PowerShell, call it on one line with absolute paths: `node "$HOME\.codex\skills\opus-fullreview\scripts\run-fullreview.mjs" --repo "<absolute workspace>" --prompt-file "$RUN\prompt.txt" --output-dir "$OUT" --session-id "$SESSION"`.

## Evidence gate

Output files (`attempt.json`, `evidence.json`, `result.json`, `run.log`, `report.md`) live under `$OUT/`. Transcripts live under `$OUT/claude-config/projects/<workspace slug>/`.

Accept only when `run-fullreview.mjs` exits `0` and `$OUT/evidence.json` reports `verdict: "PASS"`, plus the shared checks in `SKILL.md` Step 4. Any read under `$OUT` outside the session's own `tool-results/` folder (such as `$OUT/claude-config/` transcripts, `.claude.json`, or `sessions/*.key`) rejects the run and quarantines the output.

**Narrow `~/.claude.json` stop-and-ask path:** if `run-fullreview.mjs` exits `1` with `$OUT/evidence.json` `verdict: "FAIL"` and `persistent_configuration_unchanged` is the **only** failing `PASS` predicate in `$OUT/evidence.json` — specifically, no other predicate fails (including `changed_tracked_files` having length 1 whose normalized path resolves to `<home>/.claude.json`, `claude_config_dir` resolving to `$OUT/claude-config`, `exit_code: 0`, `cli_is_error: false`, `session_id` matching the recorded UUID, `eligible_max_account_verified_by_trace: true`, `message_attempts > 0`, `request_models` and `response_models` both equal to `[<verified model>]`, `cli_model_usage_verified: true`, `runtime_route_unchanged: true`, `parent_environment_unchanged: true`, `bg_terminated: false`, `permission_denials: []`, `protocol_errors: []`, and non-empty `$OUT/report.md`) — do not silently accept the run, because a hash diff alone cannot prove another Claude process wrote `~/.claude.json` rather than the review child. Stop and ask the user (disclosing the `~/.claude.json` change, the verified predicates, and whether another Claude session was active), and accept the run only on the user's explicit OK (or with independent OS audit evidence proving another process wrote the file). Reject any other failure.

Take resolved models from `$OUT/evidence.json` (`request_models`/`response_models`) as well as `modelUsage` and the transcripts. In the Step 6 attribution, name the route (`via local Max-pool proxy`), include `$OUT`, and disclose any `~/.claude.json` exception.
