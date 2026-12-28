# Labour signal half-tie arithmetic — controlled model-version proposal

**Decision: no live formula change.** The v81 historical lab deliberately retains the currently published model and adds a drift gate. This is a separate, entirely synthetic mathematical experiment.

The existing labour component in `sites-current/vendor/abcm/model.ts` calculates:

    clamp(round(35 + 25 × (unemployment_now − unemployment_12_months_earlier)))

Binary floating-point subtraction can move a mathematically exact half tie below the rounding threshold. This is a component arithmetic issue, not a bug in the existing integer weighted aggregation.

## Exhaustive test (synthetic, no new provider data)

Represent percentages in decimal tenths, where the integer difference is d. Before bounding, score = (70 + 5d)/2. Exact half-up rounding is floor((71 + 5d)/2). Use this formula only if both observations are explicitly validated to be decimal tenths; don't round an unknown-precision source to tenths.

| Synthetic grid | Ordered pairs | Existing one-point under-rounds | Over-rounds |
|---|---:|---:|---:|
| 0.0–10.0 percentage points | 10,201 | 461 | 0 |
| 0.0–25.0 percentage points | 63,001 | 1,618 | 0 |
| 0.0–100.0 percentage points | 1,002,001 | 7,634 | 0 |

An independent agent reproduced all 7,634 discrepancies in the full grid. Each is a half-tie case and a one-point downward error, not a source observation error. These are uniform synthetic combinations across the defined domain, **not an empirical rate or probability**.

One synthetic input demonstrates the problem: 0.0 minus 1.1 yields a legacy transformed score of 7 because the binary computation is slightly below 7.5. Exact decimal arithmetic yields 8.

The existing v81 independent retrospective verifier found that 56 labour components were one point below exact decimal (direction independently checked), and **none of the 131 scored reconstructed composites changed**. This does not guarantee future composite parity.

## Aggregate effect

At 87% coverage, correcting one labour point increases the integer weighted numerator by 8, i.e. 8/87 ≈ 0.092 unrounded points. It increases the rounded aggregate only when the original numerator modulo 87 is one of 36–43, otherwise it leaves it unchanged. These are eight residue classes, not likelihood estimates. For example, a valid illustrative numerator 4,045 rounds to 46, whereas 4,053 rounds to 47. The synthetic probe also checks analogous denominator boundaries 70, 71, 72, 81 and 100.

## Reproduce

From repository root, no dependencies or provider queries:

    node research/labour-rounding-probe.mjs

See [stored synthetic output](labour-rounding-probe-result.json).

## Proposed versioned remediation

- Preserve exact source numerical strings/scale when that precision is verified and permitted. Use integer or rational arithmetic end-to-end to the final score rounding. Do not repair ties with an arbitrary epsilon.
- Review every signal's transforms independently (including current ratios, negative values, zero denominators, missing/future periods and clamping), rather than changing just labour and implying model-wide decimal exactness.
- Introduce a new explicitly versioned model only after synthetic tests and independently allowed replay evidence. Preserve previous editions and freeze the original historical lab implementation/fixture. Compare old/new on the same eligible masks; release gate must identify intentional version changes rather than overwrite old results.
- Recheck UI explanation, public/private parity and all existing score reference tests. No scheduler, rights, source selection or data storage change should accompany a numerical-only release.

The current publicly verified score remains 51/100 at 87% coverage. This proposal is not applied to Sites or the mirrored runtime.
