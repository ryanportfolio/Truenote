# Wrong or impossible values during verification

Read from Step 5 of [../SKILL.md](../SKILL.md) when your own check prints a wrong or impossible value.

Evidence decides Confirmed vs Refuted, never how minor a finding seems. A wrong or impossible value your own check prints (negative total, a count that cannot happen) on the changed code: if the change causes it, it is a finding; if it is acceptable, list it under "checked and fine" with the reason. Same bad value on base and head, or the check itself is broken (NaN from a wrong field): report it as a verification gap, not a finding. Never leave it out of the report.
