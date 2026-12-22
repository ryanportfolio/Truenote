# Preflight details

Read from Step 1 of [../SKILL.md](../SKILL.md) when `cli` reports a version other than 0.171.0, or to interpret the preflight route.

`node "$RUNNER" --preflight` prints JSON {cli, login, chatgptLogin, gatewayProvider, ready, roles} and costs no usage. Runner docs: `.claude/scripts/codex-run/README.md`.

- `ready` true means a ChatGPT login, or `config.toml` in `$CODEX_HOME` (default `~/.codex`) sets `model_provider` to a gateway, for example a CLIProxyAPI gateway over subscription accounts. Both are normal; record which one ran in the manifest and add no caveat. When a gateway is set it carries the requests, whatever the login line says.
- The runner was checked on codex-cli 0.171.0. When `cli` reports another version, check that `codex exec review --help` still lists the flags the runner passes (`-c`, `-m`, `--base`/`--commit`/`--uncommitted`, `--json`, `-o`, `-`) before launch; examples are not product guarantees.
- Model pins live only in `.claude/scripts/codex-run/models.json` (`roles.sol`, `roles.astra`); `--role sol` takes model and effort from there. Newest-Sol check: `codex debug models` and the Sol entries at developers.openai.com/api/docs/models. If a Sol newer than `roles.sol.model` exists, run with `--model <newer id> --effort high` and tell the user the pin is stale. `astra-review` is exempt: it stays on Astra.
