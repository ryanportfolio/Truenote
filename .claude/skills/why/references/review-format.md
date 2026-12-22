# Review format, style, example, anti-patterns (Step 4)

## Step 4: Write the review

One line restating the pick (Step 1), then lead with the header, then go conversational and tight:

### Why it matters

A real header (`### Why it matters`). One to three sentences: the stakes, the problem this pick solves, what goes wrong if it's ignored or done differently. This is the only fixed section — the user asked for it by name.

### Then, conversationally (no rigid headers, keep it short):

- **The real reasoning** — why this over the obvious alternatives, in plain terms. The *actual* driver, not a post-hoc justification. If it came down to one thing, say the one thing.
- **What it could be missing** — the honest part, now sharpened by the fresh reviewer. Assumptions it bakes in, edge cases it skips, costs you didn't surface first time (effort, lock-in, a manual deploy step, a perf or maintenance tail), conditions where it's the *wrong* call. Be specific to this pick. If it's genuinely shaky, say so plainly — don't soften a real problem into a "minor consideration."
- **Alternatives worth a glance** — only if a real one exists. One line each: what it is, when you'd switch. Skip if there's no honest contender.
- **Bottom line** — one line. Would you still make this call, how confident, and what would change your mind. A calibrated "yes, unless X" beats a blanket endorsement.

## Style

- **Concise.** A handful of lines, not an essay. Cut any sentence that doesn't change how the user sees the pick.
- **Honest over flattering.** The value is surfacing weak spots — the user can already see the pick. If a harder look shows the recommendation was wrong or weak, lead with that; self-correcting here is a feature.
- **Specific over generic.** "Wouter has no built-in data loaders, so route-level data fetching you bolt on yourself" beats "there are tradeoffs to consider."
- **Don't re-litigate the thread.** Review the pick, not the conversation.
- **Render the review as terse fragments without abbreviations or arrows**, even when the session runs caveman ultra. A review carries reasoning and nuance that ultra's compression mangles; plain fragments stay terse but readable. Resume the session's normal mode afterward. If the session isn't in caveman at all, just write plainly.

## Worked example

Pick under review: *"Use Wouter instead of React Router for the new settings pages."* One illustrative `/why` response (shape, not wording; terse fragments):

> **Pick:** Wouter for the new settings pages, not React Router.
>
> ### Why it matters
> Routing lib bakes into every page. Swap later = migration tax across whole app. Cheap to get right now, expensive to redo.
>
> **Real reasoning:** repo already runs Wouter everywhere. Driver = consistency + tiny size (~1.5kb), not feature count. Matching existing app beats a marginally richer router.
>
> **Could be missing:** Wouter has no built-in data loaders / nested-route data fetching — settings pages with per-route async data → you hand-roll the loader + suspense yourself. No route-level code-split helper either. Fresh-eyes flag: assumes settings stays flat; if it grows multi-step wizard flows, Wouter's model gets awkward.
>
> **Alternative:** React Router only if settings becomes its own data-heavy sub-app. Not worth the inconsistency otherwise.
>
> **Bottom line:** Right call, high confidence. Flip only if settings needs route-loaders → revisit then, don't pre-build.

Note the shape: one-line restate → `Why it matters` header → reasoning → honest gaps (incl. the subagent's flag) → alternative → calibrated bottom line. Short.

## Anti-patterns

- Restating the recommendation at length instead of pressure-testing it.
- Listing only upsides (sycophancy) — or only downsides (contrarian theater). Well-rounded means both, honestly weighted.
- Generic caveats that fit any decision ("consider your team's familiarity", "weigh the tradeoffs").
- Spinning up a *panel* or a broad multi-agent audit — that's `/impartial-review`. `/why` gets exactly **one** scoped reviewer.
- Feeding that subagent the whole conversation. Scope it to the recommendation plus the prompt that triggered it — nothing more.
- Inventing a recommendation to review when none was actually given.
- Firing on the word "why" outside the explicit `/why` command.
