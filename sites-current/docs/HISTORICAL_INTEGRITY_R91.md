# Historical integrity and continuity · candidate review

[Español](HISTORICAL_INTEGRITY_R91.es.md)

**Status: isolated candidate, not deployed.** This round hardens factual claims and evidence boundaries without changing the model, weights, archived observations, source policy, schedule or redistribution scope. It does not claim cryptographic authenticity of existing native snapshots.


![Legacy receipt checks and hypothetical gap sensitivity across 323 frozen cutoffs](visuals/historical-integrity-r91.en.svg)

[Machine-readable candidate evidence](../../verification/r91-integrity-candidate-2027-01-01.json).

## What the public edition actually showed

Read on 1 January 2027 at 22:32 UTC via [public API](https://brange.jimblogic.chatgpt.site/api/data), [macro data](https://brange.jimblogic.chatgpt.site/api/macro/data), [health](https://brange.jimblogic.chatgpt.site/api/health) and [reliability](https://brange.jimblogic.chatgpt.site/api/reliability). Both data endpoints are rights-filtered public projections, not unfiltered native output.

- Edition 2027-01-01 04:02:07.729 UTC; recorded completion 04:02:08.158 UTC, Madrid 05:02. 24/28 windows recorded as verified by v90, 22 on time, 2 late, streak 7. Missing: December 18, 19, 24 and 25. These are v90 observations, not a v91 replay of the native receipts.
- 16,263 observations in 16 permitted series; 12/14 model inputs; nine of ten weighted signals; 87% of original weight. Credit risk is excluded, not scored zero. Independent arithmetic: 4,443 / 87 = 51.0689655… → **51/100**. A native 100% weight (if reported by private tooling) is a different scope.
- Gold is a monthly average, not a spot quotation. Release timestamps are not supplied for the 16 observation records. Neither a source label nor a source-check record proves independent provider authenticity.

## Counterexamples and guardrails

| Problem reproduced on v90 | Candidate behavior |
| --- | --- |
| FRED string `0x100`, `0b11`, `0o10` or `1e-999` treated as an observation (including fabricated zero) | Strict decimal text; finite genuine zero remains distinct from missing/malformed input. Decimal exponents retained for shared adapters; underflow in already-parsed JSON numbers cannot be detected retrospectively. |
| Conflicting snapshot rows with the same timestamp: calendar/health could certify a close when the exact-edition check rejected it | Every reader requires one row and a canonical creation time within the saved-edition/completion bounds; unchanged rows must have existed by the provider-check clock. No row or ambiguous reference cannot certify the closure. |
| Same timestamp and different stored values yielded a previous score of 46 or 55 depending on insertion order | Reject ambiguous prior timestamp rather than choose arbitrary bytes. Current reading remains independently assessed. |
| Two labels of the same reference month appeared as a +36.36% sequential change | Compare distinct periods; conflicting values withhold the sequential comparison, identical duplicates collapse. The chart also withholds conflicting annual reference periods; model annual policy remains unchanged. |
| Public projection displayed an empty SHA-256 field alongside an immutable JSON claim | Explicitly identify public reconstruction, not the native payload. Label original usable weight and the compared subset, rather than implying full verification. |

```mermaid
flowchart LR
 A[Recorded refresh attempt] --> B{One retained row<br/>at edition timestamp?}
 B -- No --> X[Unverified evidence]
 B -- Yes --> C{Canonical creation time<br/>within edition and finish?}
 C -- No --> X
 C -- Yes --> D[Consistent legacy receipt]
 D --> E[Not a cryptographic content proof]
 E --> F[Future separately versioned ID + digest receipt]
```

The legacy receipt contains a timestamp, not a native row ID and a content hash. Replacing a row with different bytes at the same timestamp and same creation clock remains indistinguishable by this check. The regression explicitly demonstrates that residual limitation. No historical receipt is retroactively upgraded. A separately reviewed, prospective ID/digest migration with crash recovery and legacy treatment is needed. Production native database rows were not inspected, so old noncanonical values may become unverified instead of being normalized.

## Frozen 90-day comparator sensitivity

Run from `sites-current/`:

```sh
python3 scripts/check-history-window-sensitivity.py
npm run release:check
```

The diagnostic independently replays the pinned 28 December native fixture plus 4 December archive. All 323 monthly cutoffs reproduce, including 248 eligible resources/FX signals and 131 scored composites. Maximum lag from the nominal 90-day target was three days (93 actual days) for both oil and dollar in February 2021; comparable oil lags 0/1/2/3 days occurred 138/103/6/1 times, dollar 137/110/0/1 times. Both Jan 1 public input windows were exactly 90 days. Synthetic longer gaps reveal a prospective method risk, not an actual published score error.

| Hypothetical maximum lag | Resource/FX signals changed | Composites changed | Newly withheld composites |
| ---: | ---: | ---: | ---: |
| 0 days | 118 | 42 | 1 |
| 1 day | 7 | 2 | 0 |
| 2 days | 1 | 1 | 0 |
| 3 days | 0 | 0 | 0 |
| 7 days | 0 | 0 | 0 |

A seven-day cap leaves this frozen sample unchanged; it does not prove the same for future data. Current policy permits an earlier comparator and exposes actual elapsed days. A new cap requires a versioned methodological review and source holiday/availability study, not silently rewriting history. This is retrospective revised data, not point-in-time knowledge, investment guidance or forecasting proof.

Sources: [FRED observation API](https://fred.stlouisfed.org/docs/api/fred/series_observations.html), [FRED v2 observation value contract](https://fred.stlouisfed.org/docs/api/fred/v2/release_observations.html), [FRED date format](https://fred.stlouisfed.org/help/data/understanding-the-data/date-format/), [ALFRED historical vintages](https://alfred.stlouisfed.org/).
