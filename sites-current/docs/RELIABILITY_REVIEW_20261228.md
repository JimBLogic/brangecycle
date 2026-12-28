# BrangeCycle: reliability and temporal integrity review · 28 December 2026

## Verified baseline

- Sites v76 source `098f887aca5a66a88e9b8945eedefcb7f8af25cf`, GitHub main `50caad0ad9f6281c6fb6925f0ebd1f1acfd252f9` (PR #15).
- Before changes, 282/282 tests passed. Public `/api/health` returned a saved native edition and recorded source check at 2026-12-28 04:02:40.411 UTC (05:02 Menorca). Private owner readback recorded a successful daily publication with sufficient coverage.
- Public and private variants must remain separate; no formulas, weights, provider requests, rights policies, collection schedules, database migrations, or archived observations are changed by this review.

## Findings and changes

| Finding | Before | Now |
| --- | --- | --- |
| Daily reliability | One current status; no bounded longitudinal proof UI | Calendar and JSON of 28 consecutive Madrid 05:00 windows, including exact 06:00 target. |
| Daily completion | Successful label could renew the clock even without a retained snapshot reference | Verify timestamp ordering and matching durable snapshot before counting the close. |
| Unchanged check | An immutable edition could appear stale solely because its date was old | Bind the latest valid unchanged check to that exact edition; distinguish verification date from comparison dates. |
| Annual baseline | Display picked the last observation in the target month, unlike the audited period matcher | Reuse the same annual-base function; no future near-anniversary daily observation, no ambiguous monthly vintage. |
| Historic public score | Previous score used saved private component scores | Recalculate from permitted raw observations at the historic cutoff. Compare individual component values, including missing inputs and coverage changes. |
| Bitcoin reference | A failed secondary read could hide a valid saved quote; old spot endpoint was intentionally withheld | Independent readback remains valid if legacy fallback fails. A dedicated attributed read-only reference API exposes the same public fields displayed in the Bitcoin page; legacy spot endpoints remain withheld. |
| Repository onboarding | README still described the October private candidate and old scheduler assumptions | Current public beta routes, source separation and verification limits. |

## Reliability contract

`GET /api/reliability` and the date-status page read only `macro_refresh_attempts` joined by timestamp to a durable `macro_snapshots` reference. This does not independently verify every provider response, snapshot payload, scheduler identity or timing of external data publication.

- Count at most one close per window. Published and unchanged are equally valid, provided mode is daily/recovery, the check and finish are ordered within the attempt's Madrid window, and the saved edition timestamp is not later than the check. Published must refer to the check's exact timestamp.
- If any valid publication exists, the window is labelled published; otherwise a valid unchanged check is labelled unchanged. Earliest valid finish before 06:00 defines on-time. Later retries never inflate the close count. Separate attempt counts preserve incompleteness.
- Current window with no recorded attempt is pending; past missing windows are unverified, not zero news. A failed/incomplete attempt does not erase the existing edition. Cross-window records are counted as attempts, not certified as closures.
- A present-day current pending window does not erase a preceding consecutive streak. Results are derived at request time from stored evidence, with dates exposed in UTC and localized only for display.
- Single bounded indexed read, no writes. More than 2,048 attempts or a DB/read failure returns unavailable, never a false all-missing calendar. Public projection excludes raw provider errors, internal IDs and restricted market data.
- The daily reading may use a recent unchanged check only when its saved reference matches the current immutable edition exactly. No historical observations, dates, scores or publications are manufactured.

## Verification scope

Separate baseline run, regression tests with SQLite and synthetic edge cases, Madrid DST, duplicate retries, malformed/out-of-order and missing-reference rows, calendar ES/EN and temporal comparisons. Live deployment and readback results must be recorded separately after publication. A normal next closure remains the only evidence that the existing scheduled job still runs on the new version.

## Historical comparison contract

Only the nearest older stored edition (strictly before the requested boundary) is inspected. Its public score is reconstructed from approved series using the same model and original cutoff, not the private stored scores. Raw dates and values must be finite, ordered, within bounds, and not later than the edition. Ambiguous or invalid input withholds the comparison; missing coverage never means zero. Display all ten nominal weights and before/after component scores; a missing component has no arithmetic change. This is a comparable reconstruction, not a statement about what the public UI displayed at the time. The new reference API is read-only and returns only the same attributed USD/EUR values and source/check timestamps already shown on the website. It never requests a provider or exposes private historical BTC quotes.

## Candidate verification before deployment

- 299/299 automated tests, TypeScript and ESLint passed (282 baseline tests plus 17 additional tests). No new provider collection; no schema migration.
- Verified v76 public macro data before deployment: 51/100, 87%, 16,241 observations; current edition 04:02:40.411 UTC. Dates chosen for live regression comparison: Dec 27 (51, 87%, quiet), Dec 21 (44, 73%, changed), Nov 28 (no compatible baseline). Historical score reconstruction can legitimately differ from the old copy of saved component scores; it must explain the difference, not silently rewrite history.

## v77 live readback and subsequent UI refinement

Deployment v77 source `787f33e6631cf1599eb3c2aa83dbc2677fc561fe` was verified on 28 December. The 28-day reliability readback found 21/28 windows with a durable verified close (18 before 06:00, consecutive streak 3); 1–3, 18–19 and 24–25 December have no matching recorded attempt in this ledger. These are gaps in durable evidence, not proof that no scheduler ran. All 21 verified windows published a new edition; a live unchanged run is still unobserved by the new calendar. ES/EN status pages each contained 28 day tiles. Public score and history remained 51/100, 87%, 16,241 observations, no restricted series in the public macro payload. The separate public Bitcoin reference returned an attributed saved quote; the restricted legacy spot endpoint remained intentionally unavailable.

**Real historical comparison correction.** On 28 December, v76 returned 44/100 at 73% for the 21 December baseline. The v77 identical-method replay returns 50/100 at 87%, using the same baseline timestamp, and the current value remains 51/100 at 87%. The reconstructed numerator is 4,379 weighted integer units / 87 = 50.3333; removing the 14-point money-expansion component (85 × 14 = 1,190) yields 3,189 / 73 = 43.6849, matching the earlier score and coverage. That arithmetic is consistent with the older projection omitting money expansion; it does not establish why the older private readiness flag was set. The current numerator is 4,473 / 87 = 51.4138. Money expansion contributes 28/87 and energy/dollar 66/87 to an exact 94/87 = +1.08046 point change. The displayed change is +1 point after rounding. No historical stored row was edited. Dec 27 remains 51→51, and the Nov 28 query still has no compatible baseline.

A desktop browser verified the daily calendar and evidence table, the 10-component weekly comparison and light/dark theme. It also exposed an existing language-switch regression: selecting one week then changing ES→EN reverted to the previous-edition control. The v78 candidate makes comparison selection an allowlisted, shareable URL state, uses it for the server-rendered result, supports back/forward and preserves it when translating. The calendar is widened to match the dashboard layout; late closes are explicitly identified; a public reconstructed baseline is labelled alongside the score and the same-coverage weighted change decomposition is shown. No additional collection or policy change.

Candidate v78: 304/304 tests, typecheck and lint passed, including URL validation, locale/anchor preservation, explicit initial server comparison and weighted change attribution. Daily close evidence is unchanged between v77 and v78. The first natural unattended close after deployment still needs readback.

## Source-specific health correction

The [official FRED CFSBCACTIVITYMFG series](https://fred.stlouisfed.org/series/CFSBCACTIVITYMFG), read 28 December 2026, reports December 2026 at 24.39024 and the update on December 22 at 09:05 CST. This independently matches the displayed saved survey observation, to the source page's displayed precision. It is a monthly **survey index**, not completed-month production or CPI. Applying the completed-month freshness guard to it incorrectly kept a verified current-month observation stale until December 31. The conservative age anchor for this series alone is now its validated observation month label; future dates and malformed labels remain rejected, and other monthly/quarterly guards and ten signal formulas are untouched. The official page identifies the series as a regional non-seasonally adjusted survey with source citation; the original linked source remains visible. No new value was collected or stored.

The native health readback also used the immutable edition timestamp alone to age every source, even after a later valid unchanged closure. Health now accepts the same strictly verified exact-edition check reference as the public comparison. Per-series actual observation age and last-known-good state still apply. This is a readback correction, not a new successful check or rewrite of stored historical health. The survey is contextual (six-force board), not an input to the weighted public score.

Candidate v79: 306/306 automated tests, TypeScript and ESLint passed. The two new tests cover the official current-month survey label and exact-edition unchanged-health rollover. Build, live readback and native next close are separate gates.
