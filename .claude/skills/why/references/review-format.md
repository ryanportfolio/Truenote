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
- **Short, in normal grammar.** No abbreviations or arrows.

## Worked example

Pick under review: *"Use Wouter instead of React Router for the new settings pages."* One illustrative `/why` response (shape, not wording):

> **Pick:** Wouter for the new settings pages, not React Router.
>
> ### Why it matters
> Every page depends on the router, so switching later means changing the whole app. It is cheap to get right now.
>
> **Real reasoning:** the repo already uses Wouter everywhere. Staying consistent matters more here than a few extra features.
>
> **Could be missing:** Wouter has no built-in data loading, so any settings page that fetches its own data needs that code written by hand. The reviewer also pointed out that this assumes settings stays simple. Multi-step flows would be awkward in Wouter.
>
> **Alternative:** React Router, but only if settings becomes its own data-heavy app.
>
> **Bottom line:** right call, high confidence. Revisit it only if settings pages need to load data per route.

Note the shape: one-line restate → `Why it matters` header → reasoning → honest gaps (incl. the subagent's flag) → alternative → calibrated bottom line. Short.

## Anti-patterns

- Restating the recommendation at length instead of pressure-testing it.
- Listing only upsides (sycophancy) — or only downsides (contrarian theater). Well-rounded means both, honestly weighted.
- Generic caveats that fit any decision ("consider your team's familiarity", "weigh the tradeoffs").
- Spinning up a *panel* or a broad multi-agent audit — that's `/impartial-review`. `/why` gets exactly **one** scoped reviewer.
- Feeding that subagent the whole conversation. Scope it to the recommendation plus the prompt that triggered it — nothing more.
- Inventing a recommendation to review when none was actually given.
- Firing on the word "why" outside the explicit `/why` command.
