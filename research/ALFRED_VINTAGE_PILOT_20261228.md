# Experimental historical-vintage study: 2008–2009

**Status: one-off personal educational research. Not deployed, not a production index, and not a prediction.** This is separate from the public [v81 retrospective laboratory](https://brangecycle.jimblogic.chatgpt.site/en/historical-lab), which intentionally uses frozen, later-revised observations. No data, job, formula, schema, policy or publication on the current Site was changed by this second study.

## Question

Could existing BrangeCycle rules be evaluated on economic data as archived for specific dates during the financial crisis, rather than present-day revised levels? The earlier laboratory had only 55% coverage in September 2008. A 70% floor prevents an invented aggregate.

We obtained ten bounded **ALFRED vintage downloads** using its ordinary documented data-download form. Each column identifies an actual historical as-of date. Four dates were requested: 2008-08-31, 2008-09-30, 2008-12-31 and 2009-06-30. Observation range 2006-01-01 through 2009-06-30; only non-missing values from the relevant column whose economic periods had ended by that cutoff were considered. This is date-resolution archived information, not an assertion that every datum was known at a particular intraday time.

## Four independently checked variants

| Variant | Available nominal weight | What changes |
|---|---:|---|
| A — exact eligible identifiers only | 62% | Seven direct vintage series: M2SL, FEDFUNDS, CPIAUCSL, UNRATE, INDPRO, TCU, GFDEBTN. Six signals. Withhold composite. |
| B — A + reconstructed term structure | 72% | On matching daily dates, calculate DGS10 minus DGS2, in percentage points. The T10Y2Y vintage ID was unavailable for this 2008 pilot; mark this as a derived alternative. |
| D — A + reconstructed debt burden | 71% | For identical quarterly dates, divide GFDEBTN (millions)/1000 by GDP (billions, nominal SAAR), then multiply by 100. The official GFDEGDQ188S series was first constructed in October 2012; this applies its documented formula to period-specific components. |
| C — A + both derived components | 81% | Eight out of ten signals eligible. Credit risk and resources/FX remain missing. |

```mermaid
flowchart TD
 A["A · 62% • score withheld"] --> B["B · + same-date yield curve → 72%"]
 A --> D["D · + same-quarter debt/GDP → 71%"]
 B --> C["C · both derived → 81%"]
 D --> C
 C --> X["Still not the 87% current public composition"]
```

| Vintage date (ALFRED as-of day) | A, 62% | B, 72% | D, 71% | C, 81% |
|---|---:|---:|---:|---:|
| 2008-08-31 | withheld | 68 | 69 | 65 |
| 2008-09-30 | withheld | 70 | 70 | 66 |
| 2008-12-31 | withheld | 74 | 75 | 70 |
| 2009-06-30 | withheld | 71 | 72 | 67 |

The formula evaluated is the existing public model (brange-public-beta-4), not a newly fitted model. The same-vintage independent arithmetic and existing model checks matched in all 16 cases (160 individual signal values). Ten ZIP files and vintage headers matched; there were no future completed-period inputs. This is a coverage and computation experiment, not statistical validation.

The scores from B, D and C have different eligible input sets. Higher coverage is not proof of greater predictive accuracy, and the difference between 70 in B and 66 in C on 30 September 2008 is a composition effect, not a historical event. The current public 87%-coverage index is not directly comparable either. We cannot infer the chance of a crisis, a trading outcome or causal mechanisms from four research dates.

## Version and unit discipline

The original 2008 INDPRO vintage uses the 2002 reference base; the current December 2026 fixture uses the 2022 reference base. Growth can be compared within a single consistent vintage but levels cannot simply be appended into a series with a different scale or benchmark revision. The Federal Reserve's [24 November 2026 G.17 revision](https://www.federalreserve.gov/releases/g17/Revisions/20261124/DefaultRev.htm) also changed historical estimates, not merely the scale.

Each stage uses only its own historical vintage column, including annual base observations. The curve calculation joins identical observation dates, not the most recent unequal dates. The debt calculation joins the same quarter, with units checked and no annualization factor invented. GDP is nominal annual-rate GDP; the documented [GFDEGDQ188S definition](https://fred.stlouisfed.org/series/GFDEGDQ188S) uses this denominator.

## Verification and reproducibility without rehosting

- [Aggregate result and source manifest, including hashes and non-missing counts](alfred-pilot-results.json).
- Primary source: [ALFRED, Federal Reserve Bank of St. Louis](https://alfred.stlouisfed.org/); original producers: Board of Governors, BLS, U.S. Treasury Fiscal Service and BEA. Retrieved 28 December 2026. Each series and its specific download form are linked in the result manifest.
- [Official download documentation](https://alfred.stlouisfed.org/help/downloaddata): choose Levels, the stated observation range, enter the four vintage dates, all observations by vintage, ZIP/text. The ZIP README documents temporal metadata. Re-download from the service subject to its current terms; the ZIP archive may have a new generation timestamp, so its full hash need not match a later download. A member CSV hash identifies the actual captured content but does not guarantee that the provider never corrects archival vintages.
- No raw ZIPs, tables, vendor README copies or data-development fixtures are deposited in this repository or Site. This report contains only independently derived research outputs, counts, source attribution and integrity evidence. No ALFRED data is ingested automatically.
- The [current FRED services terms](https://fred.stlouisfed.org/legal/) distinguish permitted educational uses and service/API storage and redistribution restrictions. Verify access, storage and rights directly before broader use; an original producer's public-domain terms do not necessarily override distribution-service terms. This is not a legal clearance opinion.

## Next step

A true historical validation needs a prespecified set of periods and benchmarks, source-specific date-level availability checks, stable eligible signal composition, explicit treatment of unavailable outcomes, and independent economic review. Correctly derived alternatives merit separate method/version records, not an automatic switch in the live model. Before any new persisted data path, use documented direct producer sources with verified rights and equivalence, or obtain written permission for the chosen service. No repository or Site data import follows from this pilot. See the [producer-native migration and rights roadmap](PRODUCER_NATIVE_MIGRATION_20261228.md).
