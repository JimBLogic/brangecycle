# Data status explained

For the active public beta implementation, see [the 28 December reliability review](RELIABILITY_REVIEW_20261228.md). The detailed legacy Phase IV operations UI below is retained as historical design documentation, not the current public state.

The compact summary separates scheduler activation, latest attempt, fully successful verification, saved immutable edition, economic observation date and next confirmed run. A successful request is not equivalent to a fully validated intake. Twenty selected-series check records with source hashes certify a complete check.

Recent verification is <=18 hours, warning >18, overdue >24. Score withholding uses the existing 36-hour source-verification allowance, failed/partial check state, and source-frequency/coverage rules. The immutable edition timestamp never substitutes for a successful provider check. Rechecking unchanged content preserves the edition ID and creates operational evidence, not news.

The 20-row source list has real GET search/filtering, observed date, check date, selected provider, fallback state and source link. Future official-release dates remain unknown unless verified; no invented calendars. Three histories separate checks, editions and economic events. Empty states distinguish first baseline, absent recent verification, no verified differences and a filter with no matches.

The immutable comparison API accepts two real IDs, rejects reversed chronology and paginates changes. A comparison needs two editions, while the series historical comparison needs two observations. Glossary and contextual help explain the distinction in ES/EN. Diagnostics expose counts and sanitized codes, never credentials.
