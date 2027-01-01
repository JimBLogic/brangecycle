# BrangeCycle
Public development repository for JimBLogic’s Bitcoin and macro-cycle research product. [Español](README.es.md) · [Public beta (ES)](https://brange.jimblogic.chatgpt.site/es/) · [English](https://brange.jimblogic.chatgpt.site/en/).

[Source and third-party attribution](THIRD_PARTY_NOTICES.md) · [Data rights and source roadmap](research/PRODUCER_NATIVE_MIGRATION_20261228.md).

## Start here

BrangeCycle is an educational research project, not a financial recommendation or a calibrated recession probability. You can read the dashboard without knowing how its model is built.

![Dated public beta example: index 51/100, eligible nominal weight 87%, 16/20 public catalogue series and 24/28 verified daily windows (21 timely).](verification/visuals/four-readings-en.svg)

*Four independent measurements, dated 31 December 2026. [Verification record](verification/release-v84-2026-12-31.json).*

| Your question | What to look for |
|---|---|
| What does the index mean? | The [cycle](https://brange.jimblogic.chatgpt.site/en/cycle) combines up to ten weighted macroeconomic signals into a 0–100 score. It summarises the model's reading, not the probability of a recession or a trading instruction. |
| How much evidence goes into it? | Coverage is the share of the model's nominal weights for eligible signals, not accuracy or a count of observations. The public beta can reach at most **87%** because the 13%-weight credit-risk signal is withheld. The coverage floor is **70%**; below it, no composite is calculated. Missing inputs are not zero. Check the [signal breakdown](https://brange.jimblogic.chatgpt.site/en/cycle). |
| How recent is the evidence? | The economic observation period, latest source verification and saved edition are distinct. A successful unchanged check can verify the same edition without replacing it. A monthly average remains monthly, even if checked today. See [data status and the reliability calendar](https://brange.jimblogic.chatgpt.site/en/data-status#reliability). |
| Why are some figures absent? | The [public data policy](sites-current/docs/PUBLIC_BETA.md) withholds S&P 500, VIX, Baa spread and historical BTC series pending rights review. The separately saved [Bitcoin reference](https://brange.jimblogic.chatgpt.site/en/bitcoin) is not a substitute for historical BTC data. Missing historical composites are not zero. |

**Explore:** [Overview](https://brange.jimblogic.chatgpt.site/en/) · [Historical laboratory](https://brange.jimblogic.chatgpt.site/en/historical-lab) · [Learn](https://brange.jimblogic.chatgpt.site/en/learn).

**Advanced:** [Methodology](https://brange.jimblogic.chatgpt.site/en/method) · [Evidence and independent arithmetic](verification/README.md) · [Reliability contract](sites-current/docs/RELIABILITY_REVIEW_20261228.md) · [Historical reconstruction limits](sites-current/docs/HISTORICAL_LAB_20261228.md) · [Reproduce the checks](sites-current/README.md#reproduce-checks).

## Release and verification history

The dated records below describe each release's observed results and outstanding checks at the time, not necessarily today's status.

### Sites v91 · Historical integrity and continuity (current production)

[Evidence and reproduction](sites-current/docs/HISTORICAL_INTEGRITY_R91.md). Strict decimal inputs, consistent legacy receipt chronology, unambiguous date/period comparisons and clearer public proof scope. The historical sensitivity gate leaves the frozen model and report intact. [Published readback](verification/post-release-v91-readback-2027-01-01.json): 526/526 tests and 10/10 hosted stages; 815 source blobs and modes exact. Existing public edition, score, calendar and comparison unchanged. Fresh routes/assets pass; 8 prior chunk URLs no longer serve, so stale tabs may need reloading. First natural v91 check is pending.

### Sites v90 · Source metadata (historical release)

[Source metadata guide](sites-current/docs/SOURCE_METADATA.md) · [Production readback](verification/post-release-v90-readback-2026-12-31.json). Published 31 December 2026; 805 common source blobs and modes verified, 495 local Node tests and 9 release-gate stages passed. No model or numeric history change. The 1 January 2027 natural closure was later observed at 05:02 Madrid; see the dated R91 readback.

### Sites v89 · Actual calculation windows

[Calculation-window guide](sites-current/docs/TRANSFORMATION_PERIODS.md). The nominal target and actual selected dates/duration are separate. The R91 sensitivity study tests possible bounds separately, without retroactive policy changes.

### Sites v88 · The selected comparison must match the address

[Release and verification record](verification/release-v88-2026-12-31.json) · [Navigation contract (EN)](sites-current/docs/COMPARISON_NAVIGATION.md) · [Portable browser fixture](verification/comparison-browser-fixture/README.md).

The v87 English overview could correctly select the previous edition after a rapid Back/Forward, then show the weekly comparison several seconds later while the URL stayed unchanged. [Production reproduction](verification/production-v87-navigation-2026-12-31.json) records the observed mismatch and its unchanged current index (51/100, 87%). The underlying router event order was not captured.

| Prior behavior | v88 |
|---|---|
| A stale restored component could display a different historical period. | The URL is the committed selection; stale SSR props and responses cannot render a mismatched baseline. |
| Previous edition could request a date during loading. | Previous needs no date; the bilingual pending message says Comparing. |
| Incomplete custom input could pretend to select an uncommitted period. | The last valid period stays selected; the input is a draft until a valid past date is entered. |
| Back/Forward or page restoration could desynchronize the language link. | Location events reconcile both the controls and language link without a global history patch. |

**Tests:** the same 13 regression tests produced 5 passes/8 failures on v87 and 13/13 on v88. Both full offline release gates passed with 445 Node tests, 21 historical-verifier methods and 8 independent public arithmetic tests each. Real Chromium component fixtures passed 18 interactions and two narrow 320/360 CSS-pixel iframe checks (not a complete Site or physical mobile device). The [reproducible fixture](verification/comparison-browser-fixture/README.md) uses only synthetic responses.

**Production:** 14/14 localized routes and 17/17 HTTP/header/access checks passed; eight healthy data bodies and the restricted 404 were identical before and after deployment; the calendar differed only by its read time. All 18 additional SSR query cases selected the intended period, including malformed/future dates and the unmodified current score. Five completed rapid history sequences in real production Chrome (three EN, two ES) stayed consistent after 6.784–10.759 seconds; one additional Spanish attempt was inconclusive because its intermediate controls were not observed, and was rerun. Six desktop surfaces also passed. [Final merged-source and five-minute stability readback](verification/post-release-v88-readback-2026-12-31.json): 790/790 source files. This is bounded evidence, not a guarantee of no future races.

The current edition remains pinned, comparisons explicitly revalidate, and no model, stored historical report, provider rights, public access, API contract or collection schedule changed. First natural closure under this release and complete mobile-device QA remain pending. Rollback: restore v87 without resetting data.

### Sites v87 · A new reading must use its own evidence

[Release and verification record](verification/release-v87-2026-12-31.json) · [Current-edition coherence (EN)](sites-current/docs/CURRENT_EDITION_COHERENCE.md) · [Public overview](https://brange.jimblogic.chatgpt.site/en/)

Before this release, a five-minute mutable cache could make the overview and macro monitor disagree when a new manual edition arrived, when the same edition received fresh proof, or when the native snapshot became unavailable. The [v86 reproduction](verification/v86-cache-regression-readback-2026-12-31.json) records those three synthetic transitions; no production incident is claimed.

| Before | Now |
|---|---|
| A cached current view could survive a newer edition or lost proof. | Every current request reads the durable native authority. Missing proof withholds the score. |
| Two separate native reads could feed the macro page. | Index and monitor share one request's snapshot, exact proof and projection clock. |
| A timestamp alone could match two distinct stored rows. | The exact proof requires a unique snapshot timestamp. A duplicate holds both scores; the independently recorded daily-window calendar does not change. |
| Previously cached comparisons could mix the current page with different evidence. | Explicit comparisons revalidate; incompatible evidence requires a reload. Already-open pages remain pinned, not a continuous stream. |

Only content-addressed immutable adaptation and canonical date timestamps are memoized; history remains separately cached. Current HTTP reads are no-store, while pinned historical reads retain their policy. The model, provider rights, input observations, historical reports, data schema and collection schedule are unchanged. No new collection was triggered.

**Local performance, fixed 16,241-observation public fixture** (median, not a live latency guarantee):

| GET | v86 | v87 |
|---|---:|---:|
| Overview, cold | 143.50 ms | 103.98 ms |
| Overview, warm | 21.00 ms | 32.32 ms |
| Macro, cold | 73.46 ms | 98.20 ms |
| Macro, warm | 73.26 ms | 39.69 ms |

The warm overview now performs a fresh authoritative proof read instead of the unsafe zero-query cache. The first macro adaptation has a measured cold cost; warm macro improves. [Portable benchmark and detailed query counts](verification/cache-performance-benchmark-v87.json). The fixture uses no real providers or native writes during measured requests.

Post-release: 14/14 localized SSR pages and 17/17 header, validator and access-boundary checks passed; all eight compared data bodies were identical and the daily calendar changed only its read time. Six real desktop Chrome surfaces passed. A second [readback beyond the previous five-minute cache lifetime](verification/post-release-v87-readback-2026-12-31.json) passed and verified the merged source mirror (787/787 files). Comparison interaction QA was DEGRADED (14/15): one intermittent English forward navigation left the selected historical period inconsistent with its URL; a bounded repeat passed, and the current score/coverage stayed unchanged. Mobile remains not tested.

Full verification: 432 Node tests + 21 Python test methods (46 subprocess runs) + independent arithmetic, all nine offline stages. Next natural closure under this release still requires observation. Content-bound proof for an externally overwritten single row remains outside the timestamp-only schema; no claim of cross-request atomicity. Rollback: restore v86 without resetting stored data.

### Sites v86 · Missing evidence is not a request to collect again

[Release and verification record](verification/release-v86-2026-12-31.json) · [Post-release stability and desktop checks](verification/post-release-v86-readback-2026-12-31.json) · [Data status](https://brange.jimblogic.chatgpt.site/en/data-status)

31 December, during the same reliability review: synthetic tests reproduced three remaining strict-JSON failures in v85 and a separate recovery risk. The independent Python verifier accepted a boolean where an arithmetic field expected the number 1, and accepted duplicate keys. A separate exact-edition proof read could fail while the daily closure remained independently recorded; v85 could then mistake unavailable verification for a partial model and authorize a recovery. No real recovery job was launched for the reproduction. [Portable v85 recovery diagnostic](verification/v85-recovery-proof-fault-probe.json) · [Historical adversarial audit](verification/v85-extended-historical-adversarial-audit.json).

| Evidence | Public reading | Recovery policy |
|---|---|---|
| Verified exact current edition; complete and sufficient model | Score and measured coverage | Not needed |
| Verified current-window proof; genuinely incomplete model | Measured coverage, composite only where eligible | One eligible recovery subject to existing policy |
| Prior valid proof for the same edition within 36 hours; today's window pending | Eligible score retained with dates | Ordinary scheduled check, no extra recovery |
| Recorded closure but exact proof unreadable, invalid or mismatched | Withhold score if current proof is unavailable; observations retained | UNVERIFIED; do not consume the recovery |

The daily-closure count describes durable successful checks, not automatic eligibility of the exact edition displayed. v86 requires matching exact proof readback before authorizing a recovery and rejects ambiguous or non-finite JSON and boolean numeric aliases before arithmetic comparisons. The full separate regeneration check still compares the report byte for byte; the standalone verifier does not certify every metadata field. No data-source, formula, historical fixture, database schema, dependency lock, collection schedule or publication-policy change.

Both independent locked workspaces passed all nine offline stages: 411/411 Node tests, 21 Python test methods covering 46 subprocess executions (44 rejected, two valid) and eight independent arithmetic checks. The four new recovery tests use LocalD1 and stub counters; no provider was contacted. The historical report remains byte-identical.

Later, on the same saved edition, the public readback still passed after the cache interval and six real Chrome desktop journeys agreed at 51/100 and 87%. All four restricted series returned HTTP 404 and anonymous owner export returned HTTP 403. The initial browser timeout remains recorded; this later verification is separate. Mobile has not been tested.

The [v85 transition-cache diagnostic](verification/cache-transition-probe-v85.json) is still open; a separate round is required to address it. First natural closure under v86 remains pending. Rollback: restore v85 without resetting stored data.

### Sites v85 · Verify the edition before displaying the score

[Release and verification record](verification/release-v85-2026-12-31.json) · [Overview](https://brange.jimblogic.chatgpt.site/en/) · [Data status](https://brange.jimblogic.chatgpt.site/en/data-status)

31 December: two reproducible v84 defects were corrected. The independent historical verifier could print a false PASS for an empty report when Python optimisation disabled assertions. And the current macro endpoint could show a score without proof of that exact saved edition, while the overview withheld it.

| Evidence for the current edition | Public result |
|---|---|
| A matching verified check no more than 36 hours old | The existing model can publish its score if eligible weight reaches 70%. |
| A matching verified check but measured weight below 70% | No composite; actual partial coverage remains visible. |
| Missing, invalid, future or expired proof | No current score; coverage is unverified, not a measured zero. |

The same saved edition can keep its previous valid check without claiming today's daily close. A saved timestamp alone is not proof. The 323-month historical report, all input data, scoring formulas, publication restrictions and scheduler are unchanged. The full gate is nine stages; 407 Node tests, 13 adversarial Python tests (26 subprocess executions), eight independent arithmetic checks, and synthetic unchanged-edition readback. The first natural close under this release is not yet demonstrated.

**Remaining limitation:** an existing 300-second server cache and 30-second client cache may temporarily show different edition revisions on the overview and macro monitor during a transition. Same-edition parity does not prove instantaneous consistency. This is a separate, reproducible diagnostic; see the [cache transition probe](verification/cache-transition-probe-v85.json). No real ingestion or schema migration was requested. Rollback: restore v84 without resetting stored data.

### Sites v84 · Read the evidence, not just the score

[Release and verification record](verification/release-v84-2026-12-31.json) · [Overview](https://brange.jimblogic.chatgpt.site/en/) · [Data status](https://brange.jimblogic.chatgpt.site/en/data-status)

31 December: the public score, nominal weight, visible series and recorded daily checks are explained separately in both languages. Held or unverifiable scores no longer imply zero measured coverage; the public policy cap is explicit, restricted values remain excluded, and observation period, source check and saved edition are distinct. The same-day natural v83 close preceded this release: 51/100, 87% weight, 9/10 eligible signals, 12/14 model inputs and 24/28 verified daily windows (21 timely). No new provider collection was requested.

The full offline release gate passed in both the Sites checkout and public mirror (394 tests, eight stages). Eight live responses, including the immutable snapshot and comparison paths, remained byte-identical; the calendar differed only by its read timestamp, and the restricted series still returned its intentional HTTP 404. See the attached verification record for exact routes and hashes. All 778 allowlisted source files match the deployed commit; 261 source files excluded from the public mirror remain unchanged. No model formulas, database schema, data publication policy, historical fixtures, dependencies or schedules changed. Rollback: restore v83 without resetting stored data.

### Sites v83 · Privacy and beta metadata

[Release and verification record](verification/release-v83-2026-12-30.json) · [Privacy (ES)](https://brange.jimblogic.chatgpt.site/es/privacidad) · [Privacy (EN)](https://brange.jimblogic.chatgpt.site/en/privacy)

30 December: corrected bilingual policy (automatic hosting analytics and the observed Cloudflare security cookie). Educational beta metadata and language alternates checked; indexing remains blocked pending redistribution rights review. 372/372 tests, all eight offline gates, and 323 historical months unchanged. Four data interfaces identical and reliability calendar unchanged except its read timestamp. No forced ingestion; first natural close under v83 pending. Rollback: v82 without changing D1.

### Sites v82 (historical release)

[Release record · 29 Dec](verification/release-v82.json) · [First natural close · 30 Dec 2026](verification/observation-v82-2026-12-30.json) · [Public snapshot](https://brange.jimblogic.chatgpt.site/api/snapshots/bc-c0226c08acad3ca7f54dcf6b)

On 30 December the edition was saved at 05:01:56 Madrid time in one attempt with no recovery. Native status, the ledger and the public edition agree on the time. The provisional public score is 51/100 at 87% coverage. Gold is the World Bank November monthly average. A December check does not make it a daily price. The calendar verifies stored outcomes independently of who triggered them.

Checks covered both home and calendar pages in Spanish and English, light and dark themes, keyboard controls and five Chromium viewport sizes. Physical devices remain untested. The original v82 record advised keeping the repository private; it is now publicly visible, but review [source rights](research/PRODUCER_NATIVE_MIGRATION_20261228.md) before redistribution. To roll back, restore saved v81 without changing D1.

The authoritative deployed application is mirrored in [sites-current](sites-current/); [the source sync manifest](sites-current/SOURCE_SYNC_MANIFEST.json) now enumerates 790 files by Git blob hash (v88; v87 had 787). Public repository visibility does not grant data redistribution rights; the beta’s indexing block and publication restrictions remain in effect. The prior versions are retained in Git and Sites. No GitHub Actions ingestion or deployment has been enabled.

- [Reliability calendar](https://brange.jimblogic.chatgpt.site/es/estado-datos#reliability): on 30 December, 23/28 verified windows, 20 before 06:00, 5 consecutive and 5 missing records.
- [Historical weekly comparison](https://brange.jimblogic.chatgpt.site/es/?compare=week#daily-brief-title): same-method reconstruction of Dec 21 = 50/100 at 87%, Dec 28 = 51/100 at 87%; exact change +1.08046 points. Switch language or use back/forward without losing the comparison.
- [Independent arithmetic reproduction](verification/README.md): 16/16 score outputs agree, 8/8 independent Python tests, stored public data fixture.
- [Source review](sites-current/docs/RELIABILITY_REVIEW_20261228.md) and [operational gaps](verification/operational-gaps-2026-12-28.md). [Bitcoin public reference](https://brange.jimblogic.chatgpt.site/es/bitcoin) is distinct from withheld historical BTC data.

- [Historical laboratory (ES)](https://brange.jimblogic.chatgpt.site/es/laboratorio-historico) · [EN](https://brange.jimblogic.chatgpt.site/en/historical-lab): 323 retrospective monthly cutoffs, 131 scorable, 192 withheld. Nine ABCM files and native observations total 60,154. No runtime link to ABCM and no change to real editions or live model.
- [Historical lab methodology, data provenance and limits](sites-current/docs/HISTORICAL_LAB_20261228.md). The [independent verifier](sites-current/scripts/verify-historical-lab.py) checked all 3,230 signal entries and 5,491 date/value pairs; exact-decimal composites match. 56 historical one-point labour rounding differences remain disclosed. INDPRO display now distinguishes reference bases.
- [v81 full offline release gate](sites-current/evidence/history-lab/release-gate.json): 335/335 Site tests, eight independent public-score tests, all 323 monthly outcomes, deterministic report regeneration, clean typecheck/lint/build and synthetic unchanged-state readback. [Browser evidence](sites-current/evidence/history-lab/browser-qa.json): desktop 1363 CSS px and local 320/390/768 CSS px embedded viewports; ES/EN, light/dark, CSV and direct comparison.
- [Live v81 checks](verification/live-v81-checks.json): 16 HTTP 200, one intended restricted 503; raw series, derived values and public model/coverage equal the preceding edition (51/100, 87%, 16,241 observations). Next ordinary daily check remains pending.

### Separate research (not deployed)

- [2008–2009 ALFRED vintage pilot](research/ALFRED_VINTAGE_PILOT_20261228.md): four dates, four coverage variants and 16 independently matching research outcomes; up to 81% using explicit derived equivalents. No raw vendor data stored or imported.
- [Producer-native source resilience and rights roadmap](research/PRODUCER_NATIVE_MIGRATION_20261228.md): map all sixteen public series, note DDP retirement, migration gates and prospective historical validation. No source or licensing policy is changed by this research.

- [Synthetic labour rounding review](research/LABOUR_ROUNDING_REVIEW_20261228.md): exhaustive arithmetic counterexample and versioned remediation proposal, no production formula change.
- [Archive rights separation](research/ARCHIVE_RIGHTS_REVIEW_NOTE_20261228.md): cross-project publication-policy difference requires review, not a basis for silent archive changes.

### Release record

| Sites version | Source commit | Scope |
|---|---|---|
| 73 | `a81be5f6c858f764220eacc827c2af685a973d17` | Independent Bitcoin reference |
| 74 | `2ae38a768613530c87eecc8c83f1197be5784449` | Bilingual reading panels and index breakdowns |
| 75 | `d43851b00a91d1e0738d919413e64af58d9fcadc` | Madrid-date edition comparison, mobile navigation |
| 76 | `098f887aca5a66a88e9b8945eedefcb7f8af25cf` | Daily verification window and catalog |
| 77 | `787f33e6631cf1599eb3c2aa83dbc2677fc561fe` | 28-day reliability and public historical reconstruction |
| 78 | `d492e0162ed6fa757845c27c677c27d096b07def` | Persistent comparison URL, weighted attribution and refined calendar |
| 79 | `49cfd933f18a43d5970131b3879e65ed56c2bb93` | CFSEC survey freshness and unchanged-edition health correction |
| 80 | `0fdc12372019949e16a8318394770c64418c5b42` | Durable verification parity, strict fallback equivalence, archived predecessor independence and repeatable release gate |
| 81 | `3b9b30af9830162ae7b8f78132a4d52a5e0a7a95` | Retrospective historical lab, independent arithmetic and release drift gate; no live index changes |
| 82 | `8ffe4d0979b98426bdddd9216357e650bfa09386` | Separate daily closure and current edition verification. No change to providers, history or schedule. |
| 83 | `9b0c81737d73d2c5414aea04a3523a39a8e8c413` | Bilingual privacy disclosure and beta metadata; no changes to data, model, schedule or indexing policy. |
| 84 | `6ae164c3992dd28aebd2140eb501b5ab10ebd994` | Bilingual data clarity and withheld-state interpretation; no formula, data or schedule changes. |
| 85 | `ce67886831fcd19f3aa10be7161587b744b11df7` | Exact-edition proof and fail-closed historical verification, with measured partial coverage preserved. |
| 86 | `5d80e1ac8c37b8b983ffd7b9ac463fec0823bd7a` | Exact-proof recovery isolation and strict JSON arithmetic validation. |
| 87 | `7a68e39f9ac8b13d41ff32be769e12b4011207dd` | Authoritative request-scoped edition and proof, immutable adaptation/date memo, no-store current interfaces. |
| 88 | `5646fa5392e059ecdedea4a8ef7f04829ae10f8b` | URL-authoritative comparison selection, generation-bound responses, explicit custom drafts and bilingual history reconciliation. |

### v80 resilience and release gate

- [Roundtable and durable controls](sites-current/docs/LONG_TERM_RESILIENCE_20261228.md): shared proof validation for public calendar, banner and owner state; exact-edition freshness; strict overlap for equivalent market fallbacks; no live ABCM dependency on native outage. Existing derived chart IDs and historical archive remain intact.
- [Repeatable release gate](sites-current/docs/RELEASE_GATE.md): `cd sites-current && npm run release:check` with locked dependencies. **322/322 tests + 8/8 independent arithmetic checks**, typecheck, lint, production build and synthetic SQLite unchanged readback (0 provider calls, 0 writes). [Gate record](verification/release-gate-v80-2026-12-28.json).
- [Live v80 readback](verification/live-v80-checks.json): 20 HTTP 200, one intended restricted-spot 503; all 16,241 observations and scores equal v79, public 51/100 at 87%, 21/28 verified windows. Owner-native 05:02:40 Madrid closure remains verified. No new collection or scheduler changes. First actual closure with v80 is pending.

### v79 Verification 28 December 2026

306/306 source tests, TypeScript, lint and Worker build passed. 20 public routes returned HTTP 200; restricted old spot returned the expected unavailable 503. At desktop viewport 1363px, verified both languages, light/dark, no document overflow, calendar and underlying evidence; relative and custom comparison, direct links, back/forward and language preservation. Physical devices and mobile browser widths not verified in this pass. v78 public payload matched v76 bytes exactly. v79 corrected contextual health without modifying a raw observation or score: all 16,241 observations match, all 16 score outputs match, 51/100 at 87%, and the canonical series SHA-256 matches `b804a11f1520df281c02a95f65711a3067d5dea05e6e65dd4039ddb556dc53ef`. Public health now shows 16/16 available series rather than 15/16; the [official FRED CFSEC survey](https://fred.stlouisfed.org/series/CFSBCACTIVITYMFG) confirms the December point was published on Dec 22. The four restricted catalog series remain excluded. No fresh collection was initiated.

Reproduce from `sites-current/` with Node 24, pinned pnpm lockfile and `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`. The [Sites source README](sites-current/README.md) explains data boundaries. [Final live v79 QA](verification/live-v79-checks.json), [v78 interface QA](verification/live-v78-checks.json) and independent [v79 arithmetic](verification/arithmetic-v79-2026-12-28.json) are separate repository-only evidence.

For the historical v79 release only, rollback targets were v79, v78, v77 or v76, without resetting stored data. Historic pre-import and v73 backups remain available. The first post-release check was pending at the time of this v79 record. Private native status reports S&P/VIX degraded and the durable Bitcoin spot quote stale (15-minute SLO); historical BTC is a distinct metric and its recovery remains to be verified. Redistribution restrictions are unchanged.
