# Grading findings in design documents and specs

Read when the reviewed change includes a design document or spec. For those findings this rule replaces Step 6's goal-based downgrade; code findings keep it.

Review decisions that need settling before work starts. Explain what would go wrong if the design shipped as written. Leave build and test detail to the build unless it changes a design decision or protects a guarantee. Prefer cutting over-specified detail. Rate build detail and rare recoverable failures 🟢 when they have no material consequence for the design. Flag false claims and checks that would pass with the feature missing. Security, auth and data-loss findings keep their impact severity.
