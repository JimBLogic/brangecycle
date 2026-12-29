# Madrid daily closure candidate · 29 December 2026

**Draft for review.** This patch changes the proof used for scheduling, retention and recovery. No provider, model, permissions, schedule, archive, database migration or production deployment is part of this change.

## Decision record

1. Pin GitHub main `d221fbbfff3cd2cd493dca58cf938f0a2c5e76c1` and Sites v81 `3b9b30af9830162ae7b8f78132a4d52a5e0a7a95`. All 771 manifest blobs matched the Sites checkout. The other 261 tracked Sites files were outside the mirror (205 evidence, 54 assets, 2 exports).
2. Read [the swarm handoff](https://github.com/JimBLogic/brangecycle/blob/fa2fbee94688ebb8f172c59078ed4889aaa96090/research/SWARM_RESEARCH_20261228.md). Run its unchanged, source-pinned SQLite probe on v81. All 15 cases matched the saved output byte for byte. Preserve that experiment and the published model.
3. Separate a closed Madrid window from verification of the currently displayed edition. Require the exact final attempt for partial recovery. Test the scheduler in addition to the owner job and the stored-data route.
4. Keep the published manifest pinned. [Candidate changes](daily-closure-candidate.json) record 6 replacements and 3 new tests. The candidate verifier compared all 774 mirrored files in both offline trees. It does not certify the remote deployment.

## Findings and expected behavior

| Priority | Evidence under sites-current | Impact on v81 | Candidate behavior |
| --- | --- | --- | --- |
| P1 | lib/macro-core/db/refresh.ts and daily-proof-gate-probe | A finish-time maximum accepts unbacked, noncanonical, cross-window and out-of-order attempts or hides an earlier valid proof. | Use the latest valid daily or recovery proof with a matching stored snapshot. An unsuccessful or overflowing query blocks a new write. A thrown database read propagates or returns a 503. |
| P1 | lib/macro-core/app/api/data/route.ts and tests/daily-closure-route.test.mjs | A manual edition can advance the daily deadline. | Only dayClosed advances nextDailyAt. Keep the 15 minute guard. Recalculate both body and header after finalization. |
| P1 | lib/native-macro-job.ts and tests/closure-adversarial.test.mjs | A later manual edition can reopen the owner job. Recovery can inherit proof from an unrelated attempt. | A closed day skips collection. currentEditionVerified and checkedToday require the identical durable edition. A mismatched successor returns UNVERIFIED. Validate attempt ID, timestamps, mode, outcome and persisted reference before recovery. |
| P1 | lib/macro-core/brange-scheduled.ts | A successful manual cooldown response matching the stored timestamp could report VERIFIED. | Check closure before invoking work. Re-read proof and require an exact current edition in the same window. |
| P2 | lib/macro-core/db/refresh.ts and tests/daily-closure-route.test.mjs | A future recovery timestamp could consume the ordinary slot. | Separate futureRecovery from a recovery already used. Preserve the conservative recovery lock. |
| P2 | tests/lease-durable-v81.test.mjs | Concurrency, expiry or DST could undermine a change to the gate. | Existing atomic write protections passed before and after. Six concurrent claims gave one winner. The previous owner cannot overwrite, release twice or create duplicates. |

An unchanged edition can close a day without a new snapshot. A failed recovery leaves the prior valid proof intact. The status of the latest attempt can therefore be failed even while the retained edition is verified. For a closed day with a different manual successor the scheduler can report UNVERIFIED and surface a worker alert. It must not mint another edition to suppress the alert. The scheduler and owner still use separate entry points.

## Reproduction

Use Node 24.24, Python 3 and installed locked dependencies. Run at repository root in an isolated checkout with the two commits available locally. No provider requests or live jobs are required.

```sh
baseline=d221fbbfff3cd2cd493dca58cf938f0a2c5e76c1
swarm=fa2fbee94688ebb8f172c59078ed4889aaa96090
scratch=$(mktemp -d)
git archive "$baseline" sites-current | tar -xf - -C "$scratch"
git show "$swarm":research/daily-proof-gate-probe.mjs > "$scratch/probe.mjs"
git show "$swarm":research/daily-proof-gate-probe.result.json > "$scratch/expected.json"
node "$scratch/probe.mjs" "$scratch/sites-current" > "$scratch/actual.json"
cmp "$scratch/expected.json" "$scratch/actual.json"
node verification/verify-closure-candidate.mjs
cd sites-current
node --import ./tests/loader.mjs --test tests/closure-adversarial.test.mjs tests/daily-closure-route.test.mjs tests/lease-durable-v81.test.mjs tests/native-macro-job.test.mjs tests/recovery-policy.test.mjs
npm run release:check
```

For the negative control, copy the three new test files to the extracted v81 tests directory and link its node_modules to the matching installed dependencies. Run the same first three suites there. Of 28 checks, 4 passed on the old tree and 24 failed, including assertions for the new contract fields. These counts do not represent 24 separate production incidents. The tests stub provider calls and use in-memory SQLite. Read-only and no-op paths assert zero source requests and zero D1 writes. Simulated lease tests intentionally write to disposable databases.

## Evidence and limits

- v81 baseline had 335 passing Node tests. The candidate has 363, including 28 new tests. All 41 focused tests passed. See the [machine-readable gate](daily-closure-gate.json). The Vite build warns of future native configuration loader incompatibilities. The current build uses its existing loader.
- The dated historical report remains byte-identical with 323 months, 131 scored and 192 withheld. Its SHA-256 is `2d80be470ec8c689b894785f5729009b56fd485ab45400cdfe323c8a0db89650`. The held-out 28 December arithmetic fixture is unchanged. The archive is retrospective. The patch makes no predictive claim.
- Production **v81**, read-only on 29 December. A single ordinary attempt started 05:01:22.185 Madrid, persisted the 05:01:31.912 edition and finished at 05:01:33.325. The native status confirmed the proof. Public health displayed the same minute, 22 of 28 closures verified, 19 before 06:00 and 4 consecutive. The home page displayed 51/100 at 87%, and the 22–29 December comparison used 87% on both dates. Private series status and public coverage differ. No backfill or new job.
- Browser checks on v81 included ES/EN lab, 2007–2009 withheld months, language, back/forward and a CSV download event. No claim of physical phone, candidate runtime, post-deployment, independent trigger identity or next-day verification. Existing automatic checks and ledger evidence cannot explain every absent window.

## Promotion and rollback

Hold the PR for review. Before a coordinated publication, compare the pinned base and overlay with a fresh Sites checkout, rerun the gate, review public API exclusions, exercise the candidate across phone and desktop sizes and preserve v81 as the rollback version. The manifest must match the eventual saved source version before release. After an authorized rollout, check the normal 05:00 window and any eligible 06:00 recovery against the durable ledger and public deadline. Never force a run. Revert the candidate commit and restore the previous Sites version if proof, idempotency, privacy or model parity fails. Keep historical rows intact. Separate future work includes cache indexing, old-edition projection versioning and producer rights.
