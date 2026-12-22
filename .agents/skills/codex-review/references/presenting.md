# Presenting the review

Mandatory read from Step 6 of [../SKILL.md](../SKILL.md) before grading and writing the report.

A second opinion is not automatically correct. The reviewer can hallucinate, and it reviewed without this session's context.

Order findings by severity globally (🔴 BLOCKING, 🟡 SHOULD-FIX, 🟢 NITPICK), each with `path:line`, what fails, and the consequence. Suggest a fix when it helps resolve the finding. Map Codex's native labels onto that scheme during verification (for example P0, P1, or critical to 🔴, P2 or major to 🟡, P3 or minor to 🟢), re-ranking where your verification disagrees. Grade against the change's goal: a finding limited to another code path, a rare input, a small performance cost, or extra compatibility is 🟢 whatever Codex labeled it, unless it breaks the goal; security, auth, and data-loss findings keep their impact severity. Design documents and specs follow their own grading, which takes precedence over this downgrade: mandatory read when the reviewed change includes one, [design-doc-grading.md](design-doc-grading.md). Then list "Things I checked and verified fine" (merge Codex's list with your verification results), then a "Recommendation" that is concrete about merge readiness. If you recommend another round, name the unresolved risk it would help settle.

Attribute the source from recorded run metadata: "Codex (<observed model and effort, or requested setting with resolution unverified>) reviewed <scope at source identity> via <external-review (skill read verified) | built-in rubric with `--base`/`--commit`/`--uncommitted` | custom prompt>, scope identity <verified | unverified>; N of M findings survived verification." State that the review ran from Codex and is same-vendor. Include material unavailable checks and the `$RUN` path.

With verified coverage and local checks, optional notes alone rarely justify another round. State merge readiness only when the relevant project gates and exact source identity also support it; the review itself does not authorize merging.
