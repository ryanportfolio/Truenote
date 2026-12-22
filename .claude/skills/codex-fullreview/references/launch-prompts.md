# codex-fullreview: launch command and per-scope prompts

Mandatory read from `../SKILL.md` Step 3 before launch. Launch only through the trusted runner `$RUNNER` (SKILL.md Step 1; docs: `.claude/scripts/codex-run/README.md`) from the repository root; never a hand-built `codex exec` line, never the prompt as a CLI argument.

## Launch rules (Step 3)

- Run from the repository root (or pass `--cd`). Create a new run directory atomically (`mktemp -d`); never reuse one from an earlier invocation. The runner's `--out` is a new subdirectory `$RUN/codex`; the runner refuses a non-empty one.
- Use plain exec mode (no `--review`) with `--sandbox read-only` passed explicitly: review mode exposes no agent-spawning tools, while plain exec exposes `spawn_agent`, `wait_agent`, and the other collaboration tools.
- Write the prompt to `$RUN/prompt.md` and pass it with `--prompt-file`; never pass the prompt as a CLI argument. The prompt names the exact Manager skill path chosen in Step 1, states the exact scope, and fixes the sub-reviewer settings. Name the file: on codex-cli 0.156.0 a `$skill` mention in an exec prompt is not injected, so only a file read loads the skill.
- A prompt file written by an unquoted heredoc expands `$BASE` and the other variables at write time; check that `prompt.md` holds real SHAs and no stray `$`. Do not pass `--ephemeral`: Step 4 reads the persisted session file (the runner persists it by default). The runner already disables user hooks, plugins/apps and user MCP servers per run; do not add `--keep-hooks`, `--keep-plugins` or `--keep-mcp`, and add no `--config` override (the reference command has none).
- The prompt forbids the skill's CLI fallback on purpose. Nested `codex exec` processes bill separately, leave no parent link in the session files, and usually fail inside the read-only sandbox. A run without agent tools should report that gap, not hide it.
- For a requested focus, append it to the prompt. Runtime is longer than `codex-review` and not predictable from file count.
- Background launch: Claude Code: Bash `run_in_background: true`; another runtime: any background or detached launch its shell supports. Runner stdout redirected to `$RUN/runner.log`, never through `head` or `tail`; poll `$RUN/codex/status.json` (`running`, `elapsedSec`, `events`, `last`, written every 30 s) and wait for exit. On PowerShell, create a GUID-named run directory and keep every path inside it. Monitoring and stalls: [failed-run.md](failed-run.md).
- Before launch, write run metadata `$RUN/manifest.json`: run ID, absolute workspace, requested scope, resolved base/head SHAs, CLI version, route, Manager skill path and source revision, runner command, requested role/model/effort, and start time. The runner also writes `$RUN/codex/run.json` (exact codex argv, requested model/effort/sandbox, disabled MCP names). For uncommitted work, add staged/unstaged diff identities and relevant untracked path/content hashes; a HEAD SHA alone does not identify that content. For a branch or commit scope the working tree is out of scope: record the dirty path count from `git status --porcelain --untracked-files=all` and note those paths as excluded, without hashing them. Exclude task-owned report artifacts from the requested review. Use an isolated snapshot if concurrent writers cannot stop.
- Fetch updates only the remote-tracking ref, so a local branch name can silently compare against a stale base.

## Example

For example, a branch diff in a POSIX shell:
```bash
mkdir -p .tmp
RUN=$(mktemp -d "$PWD/.tmp/codex-fullreview-XXXXXXXX")
git fetch origin main || exit 1
# Trusted runner: default branch copy, never the reviewed HEAD (rules below)
mkdir -p "$RUN/runner" && MSYS_NO_PATHCONV=1 git show origin/main:.claude/scripts/codex-run/codex-run.mjs > "$RUN/runner/codex-run.mjs"
MSYS_NO_PATHCONV=1 git show origin/main:.claude/scripts/codex-run/models.json > "$RUN/runner/models.json"
# Installed skill's runner (plugin cache, user-level install), trusted only outside the reviewed checkout
SKILL_DIR="<absolute folder holding the active SKILL.md>"   # codex-fullreview or astra-fullreview
SKILL_RUNNER=$(cd "$SKILL_DIR/../../scripts/codex-run" 2>/dev/null && pwd -P)
REPO_TOP=$(cd "$(git rev-parse --show-toplevel)" && pwd -P)
lc() { printf '%s/' "$1" | tr '[:upper:]' '[:lower:]'; }   # Windows paths keep the typed case
case "$(lc "$SKILL_RUNNER")" in "$(lc "$REPO_TOP")"*) SKILL_RUNNER= ;; esac
if [ -s "$RUN/runner/codex-run.mjs" ] && [ -s "$RUN/runner/models.json" ]; then
  RUNNER="$RUN/runner/codex-run.mjs"   # manifest: runner = origin/main $(git rev-parse origin/main)
elif [ -n "$SKILL_RUNNER" ] && [ -s "$SKILL_RUNNER/codex-run.mjs" ] && [ -s "$SKILL_RUNNER/models.json" ]; then
  RUNNER="$SKILL_RUNNER/codex-run.mjs"   # manifest: runner = installed skill's runner, $SKILL_RUNNER
elif [ -s "$HOME/.claude/scripts/codex-run/codex-run.mjs" ] && [ -s "$HOME/.claude/scripts/codex-run/models.json" ]; then
  RUNNER="$HOME/.claude/scripts/codex-run/codex-run.mjs"   # manifest: runner = user install
else
  echo "No trusted runner: stop and ask the user"; exit 1
fi
node "$RUNNER" --preflight || exit 1
BASE=$(git merge-base origin/main HEAD); HEAD_SHA=$(git rev-parse HEAD)
MODEL=$(node -p "JSON.parse(require('fs').readFileSync(process.argv[1],'utf8')).roles.sol.model" "$(dirname "$RUNNER")/models.json")
# Use Step 1's selected absolute path. This shows the trusted default-branch route.
mkdir -p "$RUN/trusted"
git archive --format=tar --output="$RUN/manager.tar" origin/main .agents/skills/impartial-review || exit 1
tar -xf "$RUN/manager.tar" -C "$RUN/trusted" || exit 1
MANAGER_SKILL="$RUN/trusted/.agents/skills/impartial-review/SKILL.md"
[ -s "$MANAGER_SKILL" ] || exit 1
# write $RUN/brief.md first (SKILL.md Step 3), unless fully blind
cat > "$RUN/prompt.md" <<EOF
Read $MANAGER_SKILL completely and act as its Manager on the branch diff: base $BASE, head $HEAD_SHA. Read the full git diff $BASE $HEAD_SHA. If output is cut off, read the rest by path or in pages until the whole diff is covered. Spawn fresh-context sub-reviewers with spawn_agent, fork_turns "none", model $MODEL, reasoning_effort high, as the skill directs; each is a leaf reviewer. Start no codex exec or other reviewer CLI process; if agent tools are missing, say so in the report. Author brief: $RUN/brief.md; give it only to the intent reviewer, as the skill directs; every other sub-reviewer gets the diff without it. No file edits, no Git writes, no publication. Verify the sub-reviewers' findings and write the final verified report. First line: Scope: base $BASE, head $HEAD_SHA. Second line: Sub-reviewers: <number spawned>.
EOF
# Bash tool: run_in_background true; then poll $RUN/codex/status.json, read $RUN/codex/result.json
node "$RUNNER" --out "$RUN/codex" --role sol --sandbox read-only \
  --prompt-file "$RUN/prompt.md" --timeout-min 60 \
  --expect-read "$MANAGER_SKILL" --expect-diff "$BASE $HEAD_SHA" \
  --label codex-fullreview > "$RUN/runner.log" 2>&1
```

- Trusted runner, in order: (1) `codex-run.mjs` and `models.json` from `origin/<default-branch>`, not HEAD, copied into `$RUN/runner`, outside `--out` (the runner reads `models.json` from its own folder). Both copies must be non-empty: Git Bash can mangle the `rev:path` argument and leave an empty file. (2) No runner on the default branch (a repo without one, or the change that adds it): the runner installed beside the active skill, `<skill folder>/../../scripts/codex-run/` (plugin cache or user-level install), only when its resolved absolute path is outside the reviewed checkout (`git rev-parse --show-toplevel`) and both files are non-empty. A skill folder inside the reviewed checkout is the untrusted copy: never use its runner. (3) Else the user's install `~/.claude/scripts/codex-run/codex-run.mjs`. (4) None of these: stop and tell the user. Only if the user confirms the reviewed change is their own trusted work may `.claude/scripts/codex-run/codex-run.mjs` from the checkout run, and the report must say so. PowerShell: `>` re-encodes native output (UTF-16 on Windows PowerShell 5.1); run the two `git show` lines through `cmd /c` or Git Bash.
- The heredoc is unquoted on purpose: `$BASE`, `$HEAD_SHA`, `$RUN` and `$MODEL` expand when the file is written. The prompt reaches Codex on stdin, so nothing expands after that. Check `prompt.md` before launch.
- Explicit user model or effort: keep `--role sol` and add `--model <id>`, plus `--effort <e>` only when the user picks one, and put the same values in the prompt's `model` and `reasoning_effort`. The `--effort medium` planning option changes both.
- Manager skill (Step 1): use the selected absolute path in the prompt, manifest and `--expect-read`. For a default-branch copy, keep the skill and its resources together.
- Report: `$RUN/codex/last.md`. Evidence: `$RUN/codex/result.json` (`threadId`, `evidence.rollout`, `spawnCalls`, `expectedReads`, `diffReads`).
- `--expect-diff` counts the Manager's matching tool-call text (`diffReads`). Inspect the corresponding results for successful full patch access. Uncommitted scope: `--expect-diff "$HEAD_SHA"` (also sets `untrackedListed`). Commit scope: `"<base-sha> <head-sha>"`.

Each scope has its own complete prompt. Substitute the resolved SHAs and `$MODEL`. In each prompt, tell the reviewer to read the rest by path or in pages if output is cut off. Append any focus the user requests:

For each scope that includes design text, add: `Put the design rubric before code areas in leaf briefs. Assign material design decisions and guarantees. Leave incidental build and test detail to implementation. Keep applicable project rules in scope.`

- Branch diff: the prompt in the example above (drop its author-brief sentence for a fully blind review).
- Single commit, where base is the parent or, for a root commit, the empty tree: `Read <manager-skill-path> completely and act as its Manager on commit <head-sha>: base <base-sha>, head <head-sha>. Read the diff with git diff <base-sha> <head-sha>. Spawn fresh-context sub-reviewers with spawn_agent, fork_turns "none", model <MODEL>, reasoning_effort high, as the skill directs; each is a leaf reviewer. Start no codex exec or other reviewer CLI process; if agent tools are missing, say so in the report. No file edits, no Git writes, no publication. Verify the sub-reviewers' findings and write the final verified report. First line: Scope: base <base-sha>, head <head-sha>. Second line: Sub-reviewers: <number spawned>.`
- Uncommitted work: `Read <manager-skill-path> completely and act as its Manager on the uncommitted working tree (staged, unstaged, untracked) against head <head-sha>. Read tracked changes with git diff <head-sha>, list files with git status --porcelain --untracked-files=all, and read each untracked file's contents. Spawn fresh-context sub-reviewers with spawn_agent, fork_turns "none", model <MODEL>, reasoning_effort high, as the skill directs; each is a leaf reviewer. Start no codex exec or other reviewer CLI process; if agent tools are missing, say so in the report. No file edits, no Git writes, no publication. Verify the sub-reviewers' findings and write the final verified report. First line: Scope: uncommitted, head <head-sha>, paths <every dirty path, comma-separated>. Second line: Sub-reviewers: <number spawned>.`

When a brief is supplied for a single commit or uncommitted work, insert the author-brief sentence after the scope, as in the branch prompt.
