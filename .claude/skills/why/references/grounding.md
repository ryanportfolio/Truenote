# Grounding the pick (Step 2), landmines

If it touches a known project landmine, check `CLAUDE.md` and the relevant `.claude/reference/` file. Typical collisions worth flagging (substitute this project's actual rules):

- **Naming / copy policies** — anything touching user-facing copy or error surfaces that CLAUDE.md constrains.
- **Manual install / migration policy** — a pick that adds a runtime dependency or a schema change may carry a manual deploy step the user must take; that's a real cost of the recommendation, not a footnote.
- **i18n / theming requirements** — a pick that adds user-facing copy or UI may fan out across locales or themes per project rules.

Verify the one or two facts the pick actually leans on. If nothing needed verifying, that's fine — don't pad.
