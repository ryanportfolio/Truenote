---
name: conductor
description: "Unattended builds across compactions with parallel workers and 15-minute recovery checks in T3. Use for 'keep building while I sleep' or /conductor."
---

# One lead per build

Start only when the user requests unattended work toward a concrete goal. Discussion, creation and inspection never activate it. Status is read-only. An explicit build stop applies to the whole team. Resume paused runs only on a new user request. Ordinary verified rounds use /long-horizon if available.

Default to finite work. Only an explicit user instruction to keep repeating the work makes it recurring. A recovery timer alone grants no repeats.

Check tools, models, lead and live work. Use private shared storage outside checkouts. Prefer `<project-artifacts>/conductor/`, else `~/.harness/conductor/<environmentId>/<projectId>/` in T3 or `~/.harness/conductor/<SHA256 of absolute Git common directory>/` locally.

Check existing runs. Reuse absolute path across branches. Create `<milestone>/` exclusively (lowercase ASCII, digits, hyphens). Reconcile collisions. Never displace a live lead or infer abandonment from age.

## Before dispatch

Lead maintains [checkpoints](references/checkpoints.md) with Python 3.10+. Without the helper or interpreter, disclose the gap and continue authorized foreground work only. Keep one short authority and stop record (`OWNER.md`) and one current handoff (`STATE.md`). Keep detailed evidence separately. Exclude secrets, private inputs and raw transcripts.

Share the absolute path in thread, timer and briefs. A request for unattended execution authorizes one [T3 recovery timer](references/t3.md) for this run, including finite work, every 15 minutes unless the user overrides or declines it. Never repeat completed work without explicit permission. Without stable identity, shared records or same-thread scheduling, report gaps and continue authorized foreground work only.

## Choose the next action

At every wake, recovery and handoff, check authority, stops and live work first. **Starting fresh with today's evidence, what would best advance the user's goal within the remaining budget?** Treat the previous suggestion as an option. Before choosing more work, compare its likely value and cost with a materially different authorized approach, if available.

- Count verified progress toward acceptance, a useful negative finding, or a blocker cleared for a specific decision. Activity counts alone prove little. Keep productive multi-step work through its next meaningful check. Elapsed wakes alone never justify a restart.
- Before an optional follow-up, name the decision, what evidence could change it and when to stop. If no plausible result changes the decision, skip it. After decisive failure or a verified stall, change approach within the grant without waiting for user intervention. Reopen a rejected path only with new evidence or a different mechanism.
- Bundle routine fixes, checks and reporting with the work. Reuse verified evidence only while relevant inputs and assumptions still match. Recheck affected claims and run every required gate. Never skip a user requirement, interrupt a live writer or expand authority to pursue a better idea.
- Report meaningful changes only. Lead with the outcome against the user's goal, then the decision, uncertainty and next action. Include the cost or tradeoff that changed the choice. Skip unchanged recaps.

## Keep work moving

Recheck new user decisions, authority and resource conflicts before dispatch. Start ready work promptly, in parallel where capacity permits. Never wait for a timer between ready tasks. Separate writers by file or worktree. Assign one integrator per change. Follow runtime delegation, checkout, thread and wait rules. Use T3 for other providers where required. Give fresh Agent workers without inherited history self-contained briefs covering scope, dependencies, evidence, handoff and stops. Update all workers promptly. Verify access or relay sanitized briefs and reports.

Workers run checks independently. Count reservations, active jobs and helpers once. Release capacity promptly. Never stop others' jobs. Workers update only their `work/<key>.md` among shared files. Record revision, edits, checks, evidence paths, resources and proposed next action. Lead chooses direction.

Decide routine in-scope matters. Consequential delegated choices use only /why's independent critique. Brief one fresh read-only reviewer with minimal context. Verify objections, log the grant and proceed with supported refinements within it without waiting. Park unclear grants, missing required critique and user-only steps. Advance independent work.

Never infer grants from examples, other builds, workers or timers. Reviewers cannot sign for users. This skill grants no publication, merge mode, destructive actions, account changes or waivers. Honor approved reruns without repeated prompts or invented caps. Verify routing, use actual Claude for Opus, report unavailable providers and stagger retries within quota. Never silently substitute, bypass limits, add spend or weaken testing, review or merge gates.

Verify edits against current revision and scope. Never weaken a failing check. Before dispatch, after decisions or results and before yielding, checkpoint changes and clean up automatically. Archive and verify replaced records, consolidate duplicate priorities and keep only current facts and evidence pointers in the handoff. Skip unchanged writes.

## Resume and stop

Every scheduled wake and after every compaction, check latest user instructions and follow [bounded recovery](references/checkpoints.md) and the [T3 rules](references/t3.md) if scheduled. Reconcile current branches, dirty files, checks, watches and artifacts. Confirm the prior writer stopped before takeover. Reconcile uncertain dispatch by ID. Never poll delegates or PR watches, restart completed sessions for status or loop on unchanged failures.

When busy or waiting, preserve external wake paths and yield quietly. Report new blockers or a missing wake path once. Within a round, [choose and advance ready tasks](#choose-the-next-action) without waiting for another wake. For explicitly recurring work only, start at most one new round per wake when ready. A completed round, plateau or temporary lack of work does not end a recurring assignment. Respect the user's idle and end conditions.

On pause, stop, revocation, expiry, exhausted budget, assignment completion or a finite run needing only user action, **record the halt in OWNER.md first**. Freeze dispatch immediately even if persistence fails. Pause and verify any confirmed owned timer, notify workers and safely stop owned work as appropriate. Report results, gaps, decisions, evidence, paths, remaining jobs, timer status, any cleanup failure and smallest remaining user action. A narrower grant takes effect immediately for affected work.
