# BrangeCycle interpretation v1.1 — verification contract

Scope: the saved edition's weighted composition, four conditional Austrian lenses, and 124 educational entries (40–70 inclusive × 4). Outside this range, the current edition can still be decomposed, but v1.1 does not supply a catalogue entry. No fitted probability, market forecast, validation by an economist, or new phase boundary is claimed.

## Evidence and editorial status

- Primary texts checked on 2026-10-14: Mises, “The Function of Prices, Wage Rates, and Interest Rates” (1946); Hayek, “The Use of Knowledge in Society” (1945); Rothbard, Man, Economy, and State, §8.2. Exact links are in `lib/market-interpretation.ts` and beside each framework in the interface.
- Framework paragraphs are editorial paraphrases. Conditional application, confirmations to seek, alternative explanations, and weakening evidence are this project's analytical choices. They are not quotations, author endorsements, or empirically calibrated model conclusions.
- The catalogue uses four shared frameworks across 31 integers, not 124 independently researched market regimes. Each entry adds a numerical hypothetical composition with canonical full-coverage weights. That illustration does not imply that the original component formulas can generate precisely that score vector. It is never substituted for observed contributions.
- No claim of external economist peer review or historical predictive validation. The references support conceptual framing; they do not validate the index, canonical coefficients or integer thresholds.

## Numerical chain

Every available component is reconstructed from its edition's historical series. The UI shows transformed inputs, observation windows, the original formula, the pre-clamp value, the rounded/clamped score, the original weight and its effective weight. Effective weight = original weight / sum of available original weights. Points = score × effective weight. Sum is reconciled with the published integer. Unavailable components retain null contributions.

`50` is only an arithmetic decomposition reference, never an estimated neutral interest rate, economic equilibrium or recession threshold. Contributions explain the current level, not temporal changes. Relative group levels are not evidence that the group's hypothesis caused the observations.

A current reading is withheld for missing coverage, withheld model status, a failed total reconciliation, or any failed transformed-input reconciliation. Partial component groups disclose their coverage. Missing evidence cannot support a positive diagnosis. Extra evidence named in the lenses (saving, sectoral investment, defaults, maturities, productivity) is explicitly not claimed as observed by this site.

The canonical model in `vendor/abcm/model.ts` is unchanged. The trace uses its exported change/delta/real-rate calculations. N-day change selects the last available observation on or before the exact cutoff, not an interpolated endpoint. The real-rate proxy aligns the nominal rate and annual CPI change to a common month and is ex post. Debt growth prefers the Treasury daily series when fresh at the edition's check timestamp, otherwise federal quarterly debt. A changed freshness view can legitimately fail a historical reconciliation; the reading then withholds rather than guessing.

## Chart chain

- Invalid points excluded; chronological sorting and duplicate-date handling are deterministic.
- X means observed date, not release/retrieval time. Tick labels are outside the plot.
- Y means the named original unit, or explicitly normalized common-base 100.
- The chosen point defaults to the most recent observation. Exact values remain in the table.
- Fitted scale is labeled; an explicit control includes zero. Narrow screens scroll instead of shrinking text to illegibility.
- Time spacing and gap thresholds are preserved in both full charts and sparklines.
- Comparisons use the same saved edition as the first series. Only common periods and positive starting values are normalized; no dual-axis unit mixing.
- CSV uses that same edition ID. Original-source links remain available and redistribution restrictions remain enforced.

## Verification limits

Automated checks cover scale geometry, calendar alignment, nonfinite values, all 124 scenario sums, all 31 priority levels, partial coverage, same-score/different-composition examples, withheld states, transformed inputs, and rendered evidence labels. Browser/mobile visual QA remains unperformed when the supported browser controller is unavailable. Numerical verification is not economic validation.
