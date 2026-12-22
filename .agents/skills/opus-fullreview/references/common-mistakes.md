# Opus full review: common mistakes

| Mistake | Required response |
|---|---|
| `--permission-mode plan`, `dontAsk`, or `--restricted` combined with `bypassPermissions` | Use `--permission-mode bypassPermissions --safe-mode --setting-sources=` with `--tools "Read,Glob,Grep,Agent"` and a prepared patch file; `plan` blocks `general-purpose` sub-reviewers, the owner requires `bypassPermissions` rather than `dontAsk`, `--restricted` refuses `bypassPermissions`, and if policy/root rejects `bypassPermissions`, stop and report without falling back |
| API or provider variable set in this session | Remove it from the child environment and continue; if auth status then fails, stop before inference |
| `--no-session-persistence` or `--bare` | Evidence or subscription auth is lost; do not use them |
| Invoking impartial-review as a skill | Skills are disabled on purpose; the Manager reads the file |
| Counting Agent calls in the Manager transcript as reviewers | Count sub-reviewer transcripts with `spawnDepth` 1 |
| Internal 600-second background wait ceiling | Set `CLAUDE_CODE_PRINT_BG_WAIT_CEILING_MS=0` for the child; wait for completed reviewer results |
| Exit 0 and a progress-only result | Incomplete review; preserve output and disclose missing coverage |
| Prompt passed as a trailing argument | A list-valued option such as `--add-dir` swallows it; pass the prompt on stdin |
| Failed or stalled run | Report once; ask before retrying |
