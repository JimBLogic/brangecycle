# BrangeCycle — independent second-round research, 28 December 2026

**Status: research candidate, not deployed.** Starting point: v81, Git main `d221fbbfff3cd2cd493dca58cf938f0a2c5e76c1`. No new provider ingestion, schedule, data, public model, ABCM archive or Sites changes were performed. This document consolidates six independent specialist investigations. It records narrow tests and evidence, not a financial or legal certification.

## 1. Original producers: exact aligned-value comparison

A bounded review of current Federal Reserve Board release pages against the pinned v81 report found:

| Producer release | Series mapped | Period | Exact matches | Largest difference |
|---|---|---|---:|---:|
| G.17 total industrial production, SA, B50001 | INDPRO | 2015-01–2026-11 | 143/143 | 0 |
| G.17 total capacity utilization, SA, B50001 | TCU | 2015-01–2026-11 | 143/143 | 0 |
| H.6 Table 1, seasonally adjusted M2 | M2SL | 2025-07–2026-11 | 17/17 | 0 |
| H.10 broad nominal daily index, selected exact month-end dates | DTWEXBGS | 2025-07–2026-11 | 17/17 | 0 |
| H.15 EFFR monthly DDP preview (validation only, expiring endpoint) | FEDFUNDS | 2025-04–2026-11 | 20/20 | 0 |
| **Total** | | | **340/340** | **0** |

These were bounded rendered source excerpts, not raw HTTP-body fixtures. This is a historical same-period numerical comparison, not a live adapter, release-time check or a proof of future continuity. The report snapshot is the comparison baseline; original producer observations are not stored in this research artifact.

Official sources: [G.17 production text](https://www.federalreserve.gov/releases/g17/Current/ipdisk/ip_sa.txt), [G.17 utilization text](https://www.federalreserve.gov/releases/g17/Current/ipdisk/utl_sa.txt), [fixed-width format](https://www.federalreserve.gov/releases/g17/data_format.htm), [H.6 release](https://www.federalreserve.gov/releases/h6/current/default.htm). G.17 rebasing must be explicitly versioned; only compare within the same unit/reference base. H.6 current HTML is a limited monthly window, not a historical archive. The current generic transport rejects HTML; any future HTML parser must be isolated rather than weakening that guard.

[H.10 daily broad index](https://www.federalreserve.gov/releases/h10/summary/jrxwtfb_nb.htm) is a narrow long-history candidate with a January 2006 base, weekly publication and documented corrections. H.15, H.10 and G.17 complete XML downloads exceed the current 8 MiB transport cap in the inspected release; do not remove the cap. The [DDP retirement FAQ](https://www.federalreserve.gov/data/ddp-retirement-frequently-asked-questions.htm) describes the transition; current release XML is overwritten, not point-in-time historical storage. [Board disclaimer](https://www.federalreserve.gov/disclaimer.htm) distinguishes generally public-domain Board information and material with exceptions; cite original producers and check source-specific permissions.

### Next adapters (never active until a shadow gate passes)

- **BLS CPI and unemployment**: the scheduled route already retrieves CUSR0000SA0 and LNS14000000. [BLS data reuse](https://www.bls.gov/bls/linksite.htm) and [API FAQ](https://www.bls.gov/developers/api_faqs.htm) provide a strong direct-source case. Require a unique exact ID, finite dated values, M01–M12 only, conflict rejection, calendar bounds, explicit revision difference, ≥5 aligned dates and no latest-date regression. Successful HTTP/API status is insufficient. Real October 2025 source gaps ([CPI](https://www.bls.gov/cpi/additional-resources/2025-federal-government-shutdown-impact-cpi-faq.htm), [CPS](https://www.bls.gov/cps/methods/2025-federal-government-shutdown-impact-cps.htm)) must remain missing, not interpolated. Annual seasonal revisions mean an older snapshot can validly differ ([CPI](https://www.bls.gov/cpi/seasonal-adjustment/), [CPS](https://www.bls.gov/cps/seasonal-adjustment-methodology.htm)).
- **Debt and GDP**: GFDEBTN is [quarterly Treasury Bulletin](https://fred.stlouisfed.org/series/GFDEBTN), millions USD NSA, not a daily Debt-to-the-Penny value. [Treasury daily dataset](https://fiscaldata.treasury.gov/datasets/debt-to-the-penny/) has a publication-date distinction; do not blindly take the nearest calendar date or confuse fiscal with calendar quarters. Require exact total-debt definition, same quarter and scale. GDP denominator is nominal SAAR billions; annual real growth is a separate series. [BEA data rights](https://www.bea.gov/help/faq/145) and [official GDP page](https://www.bea.gov/data/gdp/gross-domestic-product) are direct-source candidates. BEA discontinued quarterly release PDF/XLS tables in April 2026 ([notice](https://www.bea.gov/news/2026/gdp-second-estimate-4th-quarter-and-year-2025)); use the current authorized NIPA interface. The officially linked [vintage-history workbook](https://apps.bea.gov/national/xls/gdp-gdi-vintage-history.xlsx) is a lead only: contents not inspected.
- **WTI**: EIA's own [technical notes](https://www.eia.gov/state/seds/sep_prices/notes/pr_petrol.pdf) attribute WTI to Refinitiv/LSEG. [EIA reuse](https://www.eia.gov/about/copyrights_reuse.php) excludes certain third-party materials. No extension of raw persistence/redistribution until cleared.
- **Gold**: [World Bank dataset terms](https://www.worldbank.org/ext/en/legal/terms-conditions/datasets) have third-party exceptions. Verify exact fixing/reference, frequency, dates and upstream rights.
- **CFSEC**: [Chicago legal notice](https://www.chicagofed.org/utilities/legal-notices) and [methodology FAQ](https://api.data.chicagofed.org/CFSEC/cfsec-faqs-pdf.pdf) require rights and vintage review. Prehistorical estimates are not proof that the published number was knowable then. Do not adopt a stale downloadable URL.

## 2. Source-specific rights and provenance gate

[FRED terms](https://fred.stlouisfed.org/legal/) explicitly address software-development use, caching/storage and other restrictions. No additional FRED/ALFRED raw retrieval or development fixtures in this phase; no automatic legal inference from access or from prior one-off educational work. Preserve existing baseline data and separately review legacy permission, source rights and archive visibility. Do not promote new source paths without explicit rights evidence for each channel (retrieval, durable private storage, public raw/export, derived publication, automation). Rights cannot be inferred from a series key. Unknown permission withholds expansion, not a retroactive change to archive visibility.

## 3. Historical claims: what the existing evidence cannot support

The four ALFRED pilot dates (Aug/Sep/Dec 2008 and Jun 2009) fall during the 2008–2009 NBER recession, not ahead of it. [NBER chronology](https://www.nber.org/research/data/us-business-cycle-expansions-and-contractions) and [ALFRED vintage guidance](https://alfred.stlouisfed.org/help) matter: date-resolution archive availability is not proof of exact intraday release knowledge. No future-known outcome is a model input.

Descriptive retrospective feasibility only, based on the pinned v81 report and a conservative December 2024 outcome cutoff:

- 288 matured origins Jan 2000–Dec 2023 for a next-12-month onset target.
- 192 withheld months include 24 positives before 2001/2008; 96 scored months include 12 positives associated with **one** COVID onset.
- 94/96 scored matured origins use the identical 87% mask; remaining 2 use 81% and have no events. 35 later scored months excluded by the cutoff.
- For recession state at precisely t+12 (different target), 2 positives among scored 96, 26 among withheld 192.
- The twelve retrospective monthly scores before COVID (Mar 2019–Feb 2020) span 48–57. This is not a threshold calibration.

Conclusion: structural selective coverage, dependence among monthly rows and only one known independent recession onset in the scored sample make predictive validation insufficient. No statement that the model predicted 2008 or that an accuracy percentage is meaningful. Current/latest vintage is not true point-in-time history.

Pre-register prospective or genuinely as-of evaluation: feature availability at decision date; fixed model version, exact mask and target horizon; mature outcomes only; holdout by chronology and independent episodes; compare unconditional and term-curve baselines on identical eligible rows, report coverage/abstention, false alarms, missed events and uncertainty. Require enough independent episodes before claiming leading-warning skill. Keep recession dates evaluation-only and distinguish descriptive regimes from probabilities.

## 4. Model versioning and historical preservation

The independent labour experiment rejects silent decimal rounding corrections. Node 24.24 replayed 1,002,001 decimal-tenth pairs, 1,024 readiness masks, 87 residue classes and 20 malformed inputs. Exact candidate corrects 7,634 one-point synthetic under-rounds, no over-rounds. A separate retrospective replay of 323 rows found 56 labour +1, zero headline composite changes, but 8 real-economy subindex +1 changes (none crossed regime thresholds); this is not authenticated source precision. Synthetic cases can cross the headline and paired-subindex regime thresholds, so it is not safe to silently promote. Rational decimal-string arithmetic may be a research candidate, with explicit version and evidence about actual provider precision. A critical code review identified a separate blocker: `publicHistoricalEdition()` in `lib/public-release.ts` currently projects old editions with **the current** `calculatePublicModel`. Freezing the v81 lab JSON is not sufficient. Before any model change freeze or explicitly version both historical paths and verify old pinned output, current projection, private/public difference, threshold/mask and historical export.

Independent historical verifier currently checks the numerical values and only the nullness of regime; add independent exact regime/readiness/model-status assertions before model promotion.

## 5. Durable closure: reproduced defect, candidate only

The reliability specialist tested the pinned v81 code and two actual Drizzle migrations with Node 24.24, in-memory SQLite and a D1 adapter that throws on writes. Fifteen checks passed. Five situations incorrectly count as completed in the raw MAX(finished_at) path: unbacked publication, noncanonical finish, cross-05:00 attempt, checked-before-start, and publication whose edition differs from check. A future invalid MAX can mask a valid closure. Candidate proof rejects malformed, manual-only and future-only cases; fails closed on candidate-overflow, accepts valid unchanged retained edition and closure followed by failed recovery; both 23h and 25h Madrid DST windows pass. No database or live source was touched.

Recommended design: one proven dayClosed for scheduler/nextDailyAt, independent currentEditionVerified requiring exact persisted requestedAt/proof edition match. A valid manual edition after a normal closure must not trigger repeat daily collection. Recovery must validate the exact last attempt and persisted snapshot, not inherit the day closure flag. Full integrated route tests remain pending. Additionally, readShared lazily creates and writes an edition cache used by historical chart pins; blindly removing this breaks pins. Move idempotent native cache indexing into the writer lifecycle after migration and preserve existing pins before making reads write-free; distinguish cache writes from provider collection. Native cache outage fallback should be explicit and degraded, not a proof of current data.

## 6. Release contract

1. Preserve known source and previous version, model/report hashes, original snapshots, historical routes and raw data.
2. Fail closed on new adapter rights, unexpected source identity, malformed dates, nonfinite values, mixed reference bases/units, invalid seasonal adjustment, duplicate conflicts, partial periods, future release and stale/latest-date regression. Never silently fill gaps.
3. Prove independent exact arithmetic, edge cases and legacy historical/pinned output compatibility before promotion.
4. Distinguish read-only fixture parity, inactive shadow and deployed verification. Verify no local replay provider calls or writes. Compare stored canonical state separately from time-sensitive projected freshness.
5. Verify public restricted-data exclusions including API, chart and exports. Keep public/private models distinct.
6. Verify ordinary canonical daily closure, not just HTTP response or manual snapshot. No forced run.
7. For actual public release require full tests, ES/EN and responsive UI, rollback, exact Sites/GitHub source parity and verified ordinary follow-up.
8. No financial prediction or production adoption from this round.

See the companion synthetic artifacts and existing v81 research documents. Do not treat this private research branch as a released candidate.

## 7. Reproduce in a trusted checkout of this research branch

All research scripts are outside the mirrored Sites runtime. Node 24.24 was used; no package install or provider network needed. Commands from repo root:

    node research/labour-rational-v1.test.mjs
    node research/labour-rational-v1-replay.mjs
    node research/history-evaluation-feasibility.mjs --self-test
    node research/history-evaluation-feasibility.mjs
    node research/daily-proof-gate-probe.mjs sites-current
    node research/producer-shadow-parsers.test.mjs

The retrospective commands verify the exact v81 report hash and, for the labour replay, the existing archive hash; they do not fetch fresh source values or export underlying observations. The daily probe checks all five source/migration Git blob IDs before evaluating code in memory and rejects any baseline drift. It uses synthetic rows only and an in-memory candidate; it is not a production patch. Reproduced 15/15 with zero database writes through the read adapter. The parser prototypes use manually constructed synthetic values; their success does not establish a production HTTP adapter or verified rights. The Board 340/340 study used rendered official excerpts in memory, independently of these synthetic parser tests. No raw third-party feed fixture is included.

### Codex handoff priority

1. **Fix daily closure semantics first.** Reuse the probe; define dayClosed versus currentEditionVerified. Write full route regression for manual-before-daily, manual-after-daily, invalid durable evidence and valid unchanged edition. Prove actual lease/recovery behavior, no duplicates, and no extra source writes on no-op. Keep source and model stable. Promote only after full release gate and ordinary closure readback.
2. **Version model before arithmetic changes.** Use rational prototype as an oracle, independently validate input precision and paired/regime output, protect both pinned historical edition paths. No change until exact old projection survives.
3. **Shadow producers after source rights and transport review.** Start G.17 and BLS, compare exact identities and actual source units/dates with bounded reads, prove normal closure and no visibility/cadence regression. Each migration in its own reversible PR.
4. **Preregister historical evaluation.** Keep true vintage, retrospective and prospective studies distinct; inspect official producer vintage evidence where authorized without bulk downloads. Report missing-event denominator instead of marketing backtest accuracy.

The independent historical feasibility audit has 16/16 synthetic boundary checks. Primary proposed target is NBER state at t+12; onset in t+12 and t+6 are separate targets. Use origin and vintage evidence, exact masks, predeclared date grid, label maturity buffers (12/24/36 months sensitivity), frozen thresholds, same-origin baseline, explicit episode counts and serial-dependence-aware uncertainty. No probabilistic scoring (e.g. Brier) without actual calibration; score/100 is not probability. The sample is currently insufficient. Minimum independent held-out episodes is a future governance rule, not statistical sufficiency.

The next ordinary release closure is already scheduled for a read-only check. No new automated run is created by this branch.
