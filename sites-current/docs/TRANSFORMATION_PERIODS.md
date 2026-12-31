# Read the transformation period, not only its label

[Español](TRANSFORMATION_PERIODS.es.md) · [Data rights](PUBLIC_BETA.md) · [Historical reconstruction limits](HISTORICAL_LAB_20261228.md)

## Simple · one minute

BrangeCycle transforms observations into model inputs. The date shown for the latest source observation, the date used as the transformation baseline, the source check and the saved edition are different facts. A label such as “annual” or “90 days” defines a selection rule; it does not prove that the endpoints are exactly 365 or 90 calendar days apart.

![Fictional 90-day nominal lookback has a 182-day actual interval; missing prior-year month means no annual comparison, not zero](visuals/transformation-periods.en.svg)

| Transformation | What the label means |
| --- | --- |
| Monthly or quarterly year-on-year (YoY) | Compare a reference month with the same month of the previous year. A quarterly observation uses its reference quarter's start month. |
| Daily Treasury year-on-year | Compare against the prior anniversary, allowing a valid close up to seven days earlier. |
| Oil and dollar 90-day lookback | Use the latest observation on or before the nominal cutoff. If the nearest eligible data are older, the actual interval is longer, not an exact 90-day movement. |
| Real-rate proxy | Nominal rate minus the annual CPI change for the latest common month, not an estimate of the natural interest rate. |
| Missing, ambiguous or withheld evidence | Do not infer a comparison, a zero or economic calm. |

## Advanced · selection, units and limits

The existing model's formulas and weights are not silently changed. The 90-day selection intentionally retains the legacy lookback rule; no maximum baseline age is inferred by the label. An unbounded gap may be economically unsuitable even if the arithmetic is reproducible. A later model revision could require a maximum gap, but would need explicitly versioned tests and comparison with historical outcomes.

Monthly and quarterly changes use the same reference month of the previous year. When the source day label differs, the unique observation for that month may be used; when more than one exists, the exact matching day is preferred, otherwise the comparison is ambiguous and unavailable. Daily Treasury uses the prior anniversary (February 29 becomes February 28 in a non-leap year) with the existing seven-day lookback allowance; if no observation fits, it is unavailable. The 90-day rule selects the last observation at or before `end − 90 days`, not the first observation after it. An observed date is not a publication date.

The relative change `100 × (end / base − 1)` is a **percentage (%)**; the difference `end − base` between two rates is expressed in **percentage points (pp)**. For example, a hypothetical rate change from 2% to 3% is +1 pp, not +1%. The real-rate proxy is aligned on a common month and subtracts that month's CPI change against its prior-year reference month; the three underlying observations have different roles. The existing common-month freshness limit is 75 days. These examples are conceptual, not measurements from a provider or a change to the model.

Two synthetic reviews of the previous release found that independently reconstructing a trace could select a different observation or Treasury source even when the component rounded to the same score. In the revised presentation, Advanced disclosures use the operands selected by the accepted model calculation and its evaluation clock, not a second choice based on the newest date or a rounded-score match. If the exact evidence cannot be established, the numeric disclosure is withheld. No stored edition is rewritten.

Only verified eligible traces should display the evidence used by a formula. The exact dates used for a transformation do not assert that every observation from the intervening interval was available. Where the public beta withholds source inputs, no restricted values, dates or reconstructible derived figures are added through this disclosure. The missing credit component's rule and original weight may be inspected without publishing its inputs. This documentation does not expand the public series policy.

The chart above is a synthetic illustration, not observed market data. The historical laboratory remains retrospective; these date explanations do not recover missing vintages or reconstruct what was known at the time. See [the historical methodology](HISTORICAL_LAB_20261228.md) and [the public beta policy](PUBLIC_BETA.md).

### Validated cases · 31 December 2026

- An approved, dated **28 December** public test fixture contained a 91-day actual dollar interval and a 90-day oil interval. The diagram's separate 182-day example is synthetic.
- The independent finite date-selection oracle tested **13,332 synthetic diagnostic windows**: 7,672 nominal 90-day lookbacks, 5,480 daily annual Treasury comparisons and 180 monthly reference comparisons, with zero mismatches, provider calls or database calls. Reproduce from the source checkout with `node --import ./tests/loader.mjs tests/check-model-window-oracle.mjs`. It tests raw diagnostic selection, not public eligibility or live provider history.
- Eight local Chromium component fixtures (EN dark and ES light, at 320, 360, 768 and 1440 CSS pixels) had no horizontal document or card overflow. Keyboard disclosure retained focus and a visible focus outline. These were isolated static SSR cards with the existing CSS, not full-site or physical-device checks.
