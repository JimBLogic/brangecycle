# Producer-native source resilience and historical-vintage roadmap

**Decision record, 28 December 2026. Research only; NOT a release, rights clearance, new collection or change to the running scheduler.** Five-agent review identified that archived release values, current revised levels, source availability, source rights and public redistribution must be evaluated separately. The public v81 lab remains an isolated retrospective exercise. See [the one-off vintage study](ALFRED_VINTAGE_PILOT_20261228.md).

## Why separate original producer from distribution channel

The [current FRED terms](https://fred.stlouisfed.org/legal/) distinguish permitted educational uses and service/API restrictions on storage and redistribution. Original producer website permissions can differ from intermediary distribution terms. An open-data tag alone is not a blanket right to store or rehost an intermediary archive. Each candidate must pass a source-specific rights review before a new durable download/publish path is enabled. No conclusion that the existing application is legally noncompliant is made here; the current rights basis should be rechecked.

Native source distribution also reduces shared upstream failure. A DBnomics copy and FRED copy of one original Fed series improve delivery-path resilience but are not independent economic measurements. Producer-native access should use exact definitions, frequency, seasonal adjustment and revision/effective-time semantics.

The Fed Board's [DDP retirement announcement](https://www.federalreserve.gov/data/ddp-retirement-frequently-asked-questions.htm) is a concrete durability constraint. DDP package-building was withdrawn in November 2026; preformatted package paths are scheduled to stop on **31 March 2027**, with DDP removal planned for **1 July 2027**. Do not design new long-lived adapters against those paths. Release-specific SDMX/XML downloads linked on original statistical release pages remain a candidate, but large packages (H.6, H.15 and G.17) exceed the project's bounded 8 MiB transport. Use documented narrow official data paths where available, or bounded off-Worker extraction after rights and scale checks. Do not relax the existing request/size guards to make a source turn green.

## Exact series map (16 publicly visible series)

| Brange key / FRED ID | Original producer candidate | Existing project situation | Gate |
|---|---|---|---|
| m2 / M2SL | Board H.6, M2.M | FRED primary, DBnomics fallback | monthly SA, USD billions; verify changed component definitions and full history |
| fedFunds / FEDFUNDS | Board H.15 RIFSPFF_N.M | FRED/DBnomics | monthly average, not target-range or end-of-month value |
| treasury10y / DGS10 | Board H.15 RIFLGFCY10_N.B | FRED/DBnomics | daily constant-maturity yield in % |
| treasury2y / DGS2 | Board H.15 RIFLGFCY02_N.B | FRED/DBnomics | daily constant-maturity yield in % |
| yieldCurve / T10Y2Y | Exact same-day difference of Board 10Y and 2Y | derived fallback already contemplated | compare overlap and calendars; do not subtract latest unequal dates |
| cpi / CPIAUCSL | BLS CUSR0000SA0 | exact BLS fallback already present | monthly SA CPI level, 1982–84 = 100, exact period |
| unemployment / UNRATE | BLS LNS14000000 | exact BLS fallback already present | monthly SA civilian unemployment rate |
| federalDebt / GFDEBTN | Treasury Fiscal Data Debt to Penny, exact quarter-end total public debt | daily Treasury context already separate; quarterly equivalence not proven | exact total public debt, not public-held only; USD / 1e6; reconcile quarter-end labels |
| debtToGdp / GFDEGDQ188S | Same-quarter debt / nominal BEA GDP | FRED series; derived pilot only | match quarters, debt millions /1000 and GDP billions annual rate, version and units |
| oil / DCOILWTICO | EIA RWTC, Cushing WTI daily spot | EIA optional exact fallback already present | provider-specific third-party reuse terms, no futures substitution |
| gold / WORLD BANK monthly gold | World Bank Pink Sheet monthly USD/troy ounce average | native World Bank workbook already present | original upstream benchmark rights; not a spot quote or another fixing |
| dollar / DTWEXBGS | Board H.10 JRXWTFB_N.B | FRED/DBnomics | same broad nominal trade-weighted index and reference base; no DXY substitution |
| industrialProduction / INDPRO | Board G.17 IP.B50001.S | FRED/DBnomics | monthly SA; current 2022 base and benchmark revision, preserve earlier vintages |
| capacityUtilization / TCU | Board G.17 CAPUTL.B50001.S | FRED/DBnomics | monthly SA total industry percentage |
| realGdpGrowth / A191RL1Q225SBEA | BEA NIPA T10101, line 1 | FRED; native candidate not integrated | real quarterly annualized percentage, not simple quarterly rate |
| manufacturingSurvey / CFSBCACTIVITYMFG | Chicago Fed CFSEC activity index, manufacturing | FRED; direct route to validate | regional survey diffusion data, not national ISM PMI |

Source references:
- [Board website reuse information](https://www.federalreserve.gov/disclaimer.htm), [release-to-FRED crosswalk](https://www.federalreserve.gov/data/data-download-fred-information.htm), [G.17 narrow downloads](https://www.federalreserve.gov/releases/g17/download.htm), [DDP retirement FAQ](https://www.federalreserve.gov/data/ddp-retirement-frequently-asked-questions.htm). Exact package identity and licence still need per release confirmation.
- [BLS API](https://www.bls.gov/developers/api_signature.htm), [BLS website use and attribution](https://www.bls.gov/bls/linksite.htm). The existing native fallback can be promoted only after data parity and rights gates, not merely because the source is official.
- [Treasury Debt to Penny](https://fiscaldata.treasury.gov/datasets/debt-to-the-penny/), [Treasury API documentation](https://fiscaldata.treasury.gov/api-documentation/), [BEA API](https://apps.bea.gov/API/docs/), [BEA reproduction information](https://www.bea.gov/help/faq/145). BEA direct requires registered key, not presently needed for the v81 lab. GDP nominal SAAR is NIPA T10105 line 1; match the [documented debt/GDP formula](https://fred.stlouisfed.org/series/GFDEGDQ188S).
- [EIA WTI series](https://www.eia.gov/opendata/browser/petroleum/pri/spt?series=RWTC), [EIA reuse](https://www.eia.gov/about/copyrights_reuse.php), [EIA spot-price attribution](https://www.eia.gov/TODAYinenergy/prices.php). Do not infer direct onward redistribution rights for a third-party benchmark.
- [World Bank Pink Sheet](https://www.worldbank.org/en/research/commodity-markets), [dataset terms](https://www.worldbank.org/ext/en/legal/terms-conditions/datasets) include third-party exceptions even when the general licence is open.
- [Chicago Fed CFSEC](https://www.chicagofed.org/research/data/cfsec/current-data), [Chicago Fed legal notices](https://www.chicagofed.org/utilities/legal-notices). Direct machine-readable format/rights are not yet verified.

Four public-beta withheld series (BTC raw history, Baa, VIX and S&P 500) remain withheld. No candidate expands that allowlist. The independently saved CoinLore quote is a different product from raw BTC history.

## Implementation stages and acceptance gates

1. **Rights and origin:** classify rights for durable private storage, public raw display/exports, derivative research and automated access independently; retain evidence link, actual check date and reviewer. Unknown means no new durable import, no fallback expansion or fabricated attribution.
2. **Candidate adapter:** prioritize the two existing BLS paths, then Board release-native sources, then Treasury/BEA. Keep new calls isolated from daily closure; use bounded local test fixtures that are independently synthetic where source terms do not allow use of raw material as development data. Separate direct original processing from intermediary FRED rights.
3. **Shadow parity:** compare one source at a time with the currently relevant accepted observations when rights and data identity allow. Validate exact period labels, units, seasonal adjustment, source release/vintage, missing data, revisions, tolerances, rate limits and data size. Check overlap at monthly/quarterly or same-day resolution; a source with genuine benchmark revisions is not silently treated as an equivalent backup.
4. **Regression and rollout:** full offline gate (including v81 historical report reproducibility), native unchanged-readback, source-specific evidence, browser/API contracts, candidate rollback. Promote only after a same-method score comparison on the same eligible input mask. A missing source stays missing, not zero; the prior valid edition is preserved.
5. **Observe ordinary closure:** after an authorized release, read the next natural 05:00 Madrid daily/recovery proof; a page visit is not a scheduled execution. No historical recalculation on the visitor path.

## Point-in-time economics research, distinct from provider migration

Current original-producer downloads often return revised series, not the information known on an earlier day. The Fed release XML is overwritten with each update, per the retirement FAQ. A wide historical archive of current values is useful for retrospective studies but not a vintage archive. To evaluate historical prediction, obtain rights-cleared original release snapshots or the permitted as-of-vintage source for all selected inputs. Keep missing vintages explicit; preserve historical reference bases and definitions. The Brange model has no calibrated recession probability.

For evaluation only, pre-register the protocol before seeing full results:
- Benchmark against the independent [NBER cycle chronology](https://www.nber.org/research/data/us-business-cycle-expansions-and-contractions); use the official peak/trough dating convention. The 2007–2009 and 2020 events are useful but four event-selected dates cannot demonstrate predictive skill.
- Prespecify uniform monthly sampling, input availability and forecast horizons (e.g. 0/3/6 months); hold eligible signal composition constant for cross-date comparisons, or stratify by mask. Use time-ordered splits and untouched out-of-sample periods. Do not choose thresholds after viewing outcomes.
- Compare a simple term-structure-only baseline and an unconditional event-frequency baseline. Report coverage/withheld fraction, false positives/negatives, discrimination where a valid binary rule was prespecified, and uncertainty. Use ex-post recession dates solely as labels, not features.
- The 81% four-date experimental variant is a feasibility pilot, not a recommended signal set. Before claiming a complete real-time model, resolve rights, missing credit/resources/FX and input equivalence with primary data. No guessed data release date, no filling missing rows with zero or a current revision.

## Independent production verification following v81

ABCM v112 public archive remained byte-equivalent on series/latest/derived/provenance/evidence and edition fields before versus after the Brange release: 77,726 observations, composite 53, original 4 December edition. Public Brange native 16,241 observations, index 51 at 87%, unchanged. The owner-native read-only status showed the 28 December 04:02:40.411Z edition survived deployment, 20 series and 100% private weight; no collection was initiated for these checks. Private spot freshness, public reference quote and model signals remain distinct.

No additional automatic source collection, scheduler changes, new credentials, storage migration or Site publication is authorized by this decision record. The next ordinary read-only v81 check remains scheduled for 29 December 07:15 Europe/Madrid.
