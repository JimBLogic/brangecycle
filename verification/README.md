# Independent public score verification

This is a repository-only, offline audit harness. It is not part of the hosted Worker, does not call providers, and does not change model weights, source data, the daily schedule, or the database. The gzip fixture is the allowlisted public macro JSON actually read from the deployed site on 28 December 2026 at 12:07 UTC. Raw SHA-256 `dc2cf152bbe4d99d679bde62efba311dff8a37fa473374d9d37044b6d78e849b` matched the pre-deployment read exactly. No restricted series or private credentials included.

Reproduce with Python 3 (standard library only):

```sh
python verification/verify-public-score.py verification/fixtures/public-macro-2026-12-28.json.gz --as-of 2026-12-28T12:07:13.662967+00:00
python verification/test_verify_public_score.py -v
```

The independent decimal arithmetic reproduces the ten component labels/values (nine eligible, credit stress withheld), five pillar outputs, composite 51/100 and 87% weight. Integer-weight numerator 4,473 / 87 = 51.413793…; display rounds to 51. All 16 score outputs matched; 4/4 independent test cases passed (known fixture plus incorrect score, future observation and restricted series rejection).

[Arithmetic report](arithmetic-2026-12-28.json) · [live v78 checks](live-v78-checks.json) · [source review](../sites-current/docs/RELIABILITY_REVIEW_20261228.md).

The results establish arithmetic agreement for this dated input, not a claim that providers' measurements are independently verified, that the index is predictive, or that future editions will match. For every other edition use its own observations, public policy and explicit as-of time. A withheld edition is intentionally not a score.

## Exact-edition unchanged health integration (v79)

From the repository root:

```sh
cd sites-current
node --import ./tests/loader.mjs ../verification/test-unchanged-native-readback.mjs
```

[Recorded output](unchanged-native-readback.json) demonstrates the native read entry point with a synthetic older edition and valid later unchanged check, using a local SQLite database. Health goes from zero to 16 public eligible observations while leaving the edition timestamp and snapshot count unchanged; zero provider fetches and read-path writes. This is intentionally a synthetic integration result, not a live unchanged run.

[Final v79 live readback](live-v79-checks.json) and [independent v79 arithmetic](arithmetic-v79-2026-12-28.json) verify the survey health-only correction while preserving every permitted observation and score.

## Long-term repeatability

Run `npm run release:check` from `sites-current/` in the full mirror. See [the release gate contract](../sites-current/docs/RELEASE_GATE.md). Its full offline result includes this independent test suite and the synthetic SQLite readback. The original dated fixture and recorded reports remain immutable. The independent audit now also rejects non-numeric and out-of-domain observations, invalid date labels, duplicate JSON members, duplicate/unsorted series and non-finite constants, and recognizes a valid regional manufacturing survey within its reference month without treating incomplete M2 or CPI as fresh. Eight independent test cases pass; this is expanded validation of the same beta-4 method, not a recalculation of historical market observations. The release gate does not include live smoke checks or independently prove a scheduled closure.
