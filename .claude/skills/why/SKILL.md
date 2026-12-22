---
description: "Pressure-test a recommendation with one fresh reviewer: on /why, or before presenting own weighty rec (hard to undo, 2+ real options, real time or money at stake). Never from ordinary why questions or paraphrases."
---

# Why

User typed `/why` on a recommendation you just gave (library, approach, file layout, fix, tradeoff call). Give a quick, honest look: why it matters, real reasoning, what it might be missing. They can already see the pick: don't re-explain the conversation; explain and pressure-test the *pick*.

**Triggers:** the explicit `/why` command, or self-run before you present a weighty recommendation (see "Self-run mode" below and the caveman skill's questions rule). The word "why" used normally in conversation is not a trigger — never fire on it.

Not `/impartial-review`: one fresh subagent for distance, rest done yourself, fast.

## Step 1: Lock onto what's being reviewed

- **Default: the assistant message directly before the user's `/why`** — your own immediately-preceding turn. Don't scan further back unless that turn has nothing to review.
- Argument given (`/why the caching approach`, `/why picking Wouter`) → it scopes or redirects: maybe a specific pick inside that turn, or an earlier one. Honor the argument over the default.
- If that previous turn made **several** distinct recommendations and the argument doesn't disambiguate, ask one short question naming the candidates. Don't guess and burn the review on the wrong one.
- If the previous turn contains **no actual recommendation** (a question, a status update, a plain answer), say so in one line and stop — don't invent something to critique or reach back for an unrelated older pick without asking.

Open the final review with a single line restating the pick so the user can confirm you're aimed right. One sentence, no thread recap.

## Step 2: Ground it before you defend it

Quick, not exhaustive. Pick rests on a **checkable fact about this repo** (file exists, pattern already used, constraint applies) → confirm with a fast grep/read, don't assert. A wrong premise is the most important thing a review can catch. Pick touches a project landmine (copy policy, dependency or migration, i18n/theming) → read [references/grounding.md](references/grounding.md). Nothing to verify → don't pad.

## Step 3: Get fresh eyes on the blind spots

Before dispatch → read [references/reviewer.md](references/reviewer.md) (model, what to feed, what to ask).

- **One agent only:** `general-purpose`, fresh context, via the Agent tool. Honor an explicit user model choice; otherwise inherit the configured session model. An unavailable requested model is a capability gap, not permission to substitute silently.
- Feed it only the pick under review plus at most the single user message that prompted it. Never the whole conversation.
- If fresh dispatch is unavailable or fails, disclose that the independent check did not complete. Useful personal critique may continue, clearly labeled as self-review; it cannot complete the independent gate. A completed reviewer finding no valid criticism is a valid result, not a dispatch failure.
- You own the synthesis: drop off-base findings, fold the rest in, never relay raw output.

## Self-run mode

When you run this yourself before presenting a pick:

- The pick under review is the recommendation you are about to give, not your previous turn. Feed the subagent that draft plus the user message that prompted it.
- Do Steps 2 and 3 as written.
- Skip the Step 4 review format. Present the refined recommendation in the session's normal style with one added line: `Pressure-tested (/why): <what the reviewer changed or confirmed>`. If the check overturns the pick, lead with the new pick and say why on that line.
- No file edits for the pick until the user answers.

## Session-brief mode

Brief opens with a `/why` step (session chip from `start_session` `own_initiative`) → run it first, skip weighty gate.

- Pick under review = brief's rec. Ground it (Step 2) against freshly fetched `origin/main`; feed reviewer (Step 3) the brief only.
- Rejected → report why, stop. Do not start the brief's work until the user answers.
- Refined → apply refinement, proceed with the work, state the change in first report.
- Confirmed → proceed.
- Skip Step 4 format; one line in first report: `Pressure-tested (/why): <what the reviewer changed or confirmed>`.

## Step 4: Write the review

Before writing → read [references/review-format.md](references/review-format.md) (section rules, style, worked example, anti-patterns). Shape: one-line restate → `### Why it matters` (1-3 sentences, only fixed header) → real reasoning → what it could be missing (incl. reviewer's flags) → alternatives only if real → calibrated bottom line. Short. Terse fragments without abbreviations or arrows, even in caveman ultra.

This skill **reviews and explains — it does not implement.** No file edits while running it. If the review changes the user's mind, that's a separate follow-up. Session-brief mode is the one exception: after a confirmed or refined check, the brief's own work proceeds.
