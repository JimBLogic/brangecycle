# BrangeCycle · Public beta 2

## Scope and reproducibility

Historical responses project the approved series under brange-public-beta-2 at the stored checkedAt timestamp. This is a reconstruction, not an assertion that the previous release displayed the same score. For the same ID the native archive preserves its first saved payload. Subsequent visits use live freshness checks separately. Native inputs are evaluated at the provider edition timestamp before hashing. The legacy editorial event list remains independent of the two-snapshot comparison used by Radar.

Nominal weights are integer percentage points. The minimum stays at 70. Final rounding uses the integer numerator and denominator. Disinflation requires positive, decreasing year-over-year CPI across adjacent months, plus the existing liquidity and real stress conditions. The index is descriptive.

## Reproduce the unemployment experiment

Use the repository's Node.js 24 runtime and its locked dependencies. Both commands run offline and only print aggregates by default.

    node scripts/validate-predictive.mjs
    node --import ./tests/loader.mjs scripts/validate-index.mjs

Add --write to each command to regenerate its section of lib/predictive-results.json after an intentional sample or method change. Re-run the tests and review the bilingual copy before saving a different experiment.

The data are the archived October 13, 2026 source sample. Neither the raw file nor private series are published by the experiment. At month t, the target is UNRATE(t+12) minus UNRATE(t), in percentage points. The target's first measurement is also unknown at origin. Each ordinary least squares model has one feature and an intercept. The benchmark predicts zero change. Hold back the last two months of outcomes before January 2023 for publication lag. Require at least 15 daily observations for the preceding month's T10Y2Y average. For the index, delay daily data by seven days, use monthly observations through t−2 and quarterly values 90 days after the quarter closes. Drop origins with missing target data or insufficient coverage. Fit separately on all available training pairs. Evaluate the same 32 holdout pairs through September 2025, excluding October 2024. The last evaluated target is September 2026. Data revisions and overlapping windows preclude a claim of real-time forecasting skill. No parameters or weights were selected to improve errors on the holdout.

## Price source and operating limits

CoinLore v2 provides an independent daily BTC reference for the Bitcoin page. The API documentation explicitly permits website use with a visible source link, checked 2026-12-14 at https://www.coinlore.com/cryptocurrency-data-api . Only the server calls the fixed Bitcoin endpoint. Each non-recovery collection has one attempt with a 3.5-second limit, no key, no individual identifiers and no retries. No new schedule, paid service, database migration or browser-side requests. The price is saved in a bounded slot in the existing quote table, even when the macro edition is unchanged. Older deployments can still read the snapshot copy. The quote never forces a macro publication and does not fill the historical Bitcoin force. The last validated reference can appear for at most 36 hours after provider sync. The UI shows the provider timestamp in Madrid time. Never substitute private quotes, reuse this as a historical closing price, or export the raw feed.

The optional local command node scripts/check-crypto-apis.mjs checks three documented keyless interfaces once each and reports status only. It is not part of the production Worker or CI. CoinGecko and CoinMarketCap data are not republished. See https://www.coingecko.com/en/api/pricing and https://coinmarketcap.com/api/keyless/ . No credentials are needed for this check.

## Release verification

After an authorized deployment and the next natural daily publication, compare the edition ID across the API and Radar, verify the BTC reference timestamp, EUR and USD attribution, and check that native public pages still exclude restricted CSV, prices and raw history. Confirm the previous snapshot and a new snapshot compare correctly. For rollback, retain the previous public beta. No change to ABCM is required.
