# codex-fullreview: preflight details

Read from Step 1 of [../SKILL.md](../SKILL.md) when `cli` reports a version other than 0.171.0, and when choosing the Manager skill copy. The stop, login and gateway-billing lines stay in SKILL.md.

- The reviewed change can edit the checkout's runner, which runs with your permissions outside Codex's sandbox. Runner order and commands: [launch-prompts.md](launch-prompts.md).
- Preflight: `node "$RUNNER" --preflight` prints JSON (`cli`, `login`, `chatgptLogin`, `gatewayProvider`, `ready`, `roles`); exit 1 means not ready. Record `cli` and the route.
- Checked on codex-cli 0.171.0; on another version, note it and check `codex exec --help` if a run fails on flags.
- Accepted routes, either one: preflight reports `chatgptLogin: true`, or `gatewayProvider` is set (a gateway in `$CODEX_HOME/config.toml`, for example a CLIProxyAPI gateway over subscription accounts). Both are normal; record which one ran in the metadata, no caveat. When a gateway is set it carries the requests, whatever the login line says.
- `ready: false` means logged out or API-key login, and no gateway.
- Manager skill: use `.agents/skills/impartial-review/SKILL.md` at the repo root only when the skill and its resources match the reviewed revisions and the working copies match them. Otherwise copy the folder from the freshly fetched default branch into the run directory and use that copy in the prompt and `--expect-read`. If the repository has none, use the global copy at `~/.agents/skills/impartial-review/SKILL.md`, expanded to an absolute path, and name that path wherever the prompts say `.agents/skills/impartial-review/SKILL.md`.
- Model: the pin lives only in `models.json` beside the runner (`roles.sol`); this skill names no model id. The prompt needs the literal id for sub-reviewers, so read it from the trusted runner's copy (Step 3).
