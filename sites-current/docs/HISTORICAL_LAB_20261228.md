# Historical cycle laboratory — 28 December 2026

**Scope:** an offline, deterministic retrospective research feature. It is not a live ingestion path, a vintage database, a point-in-time backtest, a prediction or a replacement for any published edition.

## Roundtable and decisions

| Perspective | Decision and evidence |
|---|---|
| Data | Reuse the nine already published, checksum-addressed ABCM history files, never ingest from the archived service. Exact static-file parity with the archived edition was checked. Native Brange observations own all overlapping periods. |
| Economics / engine | Use the existing public ten-signal formulas, readiness/freshness policies, integer weighted aggregation and 70% coverage gate. Do not select incomplete observation periods or invent missing values, a publication timestamp, or historical coverage. Evaluate month ends, in UTC, from 2000-01 to 2026-11; actual release dates and revisions were not available. |
| UX | Dedicated ES/EN route, separate coverage and score charts, line breaks for missing scores or changed signal masks, explicit no-score state; inspect individual inputs, compare dates only with identical signal availability, CSV output scoped to reconstructed results. |
| QA | Independent Python arithmetic and date/value readback for every reconstructed month; test on the same captured dataset, not synthetic substitutes; retain exact artifacts and assert deterministic replay. |
| Critical review | Pre-2015 lack of model inputs means no defensible composite; later revisions may appear in early periods. No forecast/causal claims, no mixed-vintage performance evaluation, no automatic updates or dependency on ABCM. No changes to the current index, source rights, existing scheduling or persisted editions. |

## Data lineage

- ABCM frozen edition: **2026-12-04T07:58:52.946Z**.
- Native Brange published edition: **2026-12-28T04:02:40.411Z** (public variant brange-public-beta-4).
- 16,241 native + 43,913 already integrated additional observations in nine historical files = 60,154 source observations. This is the size of the available source inventory, not the number of rows used in every calculation. Some observations predate 2000 or postdate the last completed month.
- Historical files are all before 2015; the archive has no internal missing native dates to fill. No duplicates inserted. 16,160 dates overlap across source observations; 16,104 exact, 43 floating-point representation differences below 1e-10, 13 nontrivial numeric differences (M2, INDPRO, TCU and Chicago survey); 81 newer native-only. Native values take precedence. No raw restricted series copied to the lab.
- BTC history, S&P 500, VIX and Baa remain outside the public policy. The lab has no permission to change that.
- Archived file hash prefixes were individually compared against full hashes and data rows; the original import manifest is not regenerated or re-signed.

| Historical month | Composite | Eligible weight |
|---|---:|---:|
| 2008-09 | withheld | 55% |
| 2016-01 | 51 | 81% |
| 2020-03 | 61 | 87% |
| 2022-06 | 54 | 87% |
| 2026-11 | 51 | 87% |

323 monthly cutoffs; 131 scored and 192 withheld. First scored month: January 2016. Monthly weights: 75 at 49%, 117 at 55%, 1 at 70%, 2 at 81%, 128 at 87%. Missing score is null, not zero; a change in signal set blocks direct score deltas. The monthly index uses the observations available in the **frozen data vintages**, not necessarily data known at that month. Therefore even a matching contemporary value does not establish a point-in-time prediction.

## Reproduction (no network)

Only the already-public Brange series were extracted into a compressed pinned fixture (evidence/history-lab/public-edition-20261228.json.gz). The archive files and manifest are existing sources. The generator verifies their SHA-256, canonical dates, ranges, identity, counts and cutoff boundaries. The report records hashes of the native compressed payload's uncompressed JSON, the original public response, the manifest and all nine raw static files.

From the Site checkout with locked dependencies installed:

    npm run history:check
    python3 scripts/verify-historical-lab.py

To deliberately regenerate the exact pinned research artifact:

    node --import ./tests/loader.mjs scripts/build-historical-lab.mjs --write

The report is bundled only on the historical lab route, and the engine is not executed at request time. Offline replay took approximately 26 seconds on the verification computer. The public route performs no database reads, provider calls, writes or automatic refreshes for the lab. Its two underlying edition timestamps are displayed rather than claiming current observation or ingestion.

### Independent numeric verification

The Python verifier reproduces all 323 monthly cutoffs, 3,230 individual signal entries and 5,491 evidence date/value pairs; it separately calculates all weighted composites in exact decimal arithmetic. There are **zero composite differences** against exact decimal on these data. 56 historical labour signal values differ by one point because the existing floating-point half-tie arithmetic is not decimal exact. Deliberately retain the published algorithm and disclose this limitation. A decimal-half-tie correction would require separate model-policy review and historical versioning, not a silent backfill. Do not confuse a same-coverage comparison or a model-consistency test with economic predictive validity.

## Next research milestone

1. Obtain historically available release/vintage records (official ALFRED real-time vintages for permitted US government series). M2SL, INDPRO, TCU and GFDEBTN have ALFRED series metadata predating 2008, but individual vintages must be verified. Some exact current identifiers lack archived 2008 vintages (T10Y2Y, GFDEGDQ188S, DTWEXBGS, DCOILWTICO); archive start dates do not prove the underlying measure did not exist. Strict same-ID theoretical coverage is at most 62%. Same-vintage 10Y minus 2Y could restore ten weight points; same-vintage nominal debt/GDP could restore nine if GDP source metadata, units, timing and rights are verified. No substitution for dollar/oil without explicit equivalence evidence. See [ALFRED metadata](https://alfred.stlouisfed.org/series), [real-time observations API documentation](https://fred.stlouisfed.org/docs/api/fred/series_observations.html) and [ALFRED date limitations](https://alfred.stlouisfed.org/help). Validate actual vintage availability and rights for each input individually. Do not assume releasedAt from period labels; no guessed release dates.
2. Keep any extended dataset in a separate research version; establish provenance and vintage identity, independent checks and coverage. If a valid 2008 composite cannot reach the existing 70% gate, it remains withheld.
3. Compare vintage-limited out-of-sample results with simple benchmarks, unavailable cases, lag assumptions and uncertainty. Keep that study separate from this retrospective illustration and from the live index.
4. Review the existing labour half-tie issue as a standalone model version; only promote it after regression checks and explicit historical compatibility policy.

## Source-basis correction (presentation only)

The Federal Reserve Board's [G.17 annual revision of 24 November 2026](https://www.federalreserve.gov/releases/g17/Revisions/20261124/DefaultRev.htm) combines rebasing and benchmark revisions; this was not necessarily a simple rescale. Official ALFRED INDPRO metadata records the rebasing from 2017 = 100 to 2022 = 100 on 24 November 2026: https://alfred.stlouisfed.org/series?seid=INDPRO. For the preserved 4 December ABCM and the 28 December BrangeCycle releases, all 12 observations for 2022 average 100.0000083333 (rounding), while 2017 averages 98.8901416667. The lab labels its pinned data with 2022 = 100. General Brange displays use neutral index points and explain the vintage dependence. No observations, arithmetic or stored units are changed; the legacy registry machine unit remains unchanged to preserve stored and shared API contracts. In particular older raw JSON/CSV metadata may retain its recorded legacy unit; a future versioned metadata migration must distinguish source-vintage bases rather than blanket-relabel historic rows.

The byte-for-byte reconstruction is deliberately a release gate. If formulas are revised later, register a separate research/model version or freeze a copy of the exact old calculation before regenerating this artifact; do not silently overwrite it. The original source response SHA-256 is recorded capture evidence, not recomputable from the normalized pinned fixture alone; the fixture hash itself is independently recomputed.
