# BrangeCycle — independent data-health verification fix (2026-10-15)

> **DRAFT / NOT DEPLOYED / OFFLINE CI PASS (70/70), HOSTED QA NOT DONE**
>
> This branch is based on GitHub release `release/brangecycle-0.1.0-rc.6` at `cb6063d3a968e01baf034695ee68786d8460280a`. The owner-private Site has since received newer visual/product revisions, reportedly including v1.1, 78 tests and 16 hosted checks. **Do not deploy this branch directly or overwrite newer Sites source.** Reconcile the current canonical Site implementation before integrating. ABCM must remain untouched.

## Verified historical problem

- Old `serveEdition` withholds the score when the immutable economic `edition.committedAt` becomes older than 36h.
- `checkEconomy` intentionally commits a job without creating a new edition when the content hash is unchanged.
- Consequently, a successful no-change check does not refresh the score's verification window.
- The old `/api/health` classified check recency by the most recent completed attempt timestamp, even if the job was `FAILED` or `DEGRADED`.
- The last documented hosted D1 job was on 2026-10-13. Work reported scheduling was still disabled by the user's five-task plan limit. **The scheduler is NOT fixed by this PR.**

## Change

1. `Store.lastRun()` returns the latest finished job plus `last_verified_at`, computed from the most recent run whose persisted status is exactly `COMPLETED` with a non-null completion timestamp, positive upstream request count and saved snapshot ID. This uses one SQL query with a scalar subquery, avoiding an extra D1 read for the existing shared read-view.
2. `serveEdition(edition, now, lastVerifiedCheckAt)` calculates the 36h verification window from the later of the immutable edition commit and last fully successful verification. A failed/degraded run must not be passed as evidence of a completed verification. This does **not** change the model formula, vintage or snapshot hash.
3. `/api/data` and the bilingual SSR page pass the persisted verification timestamp.
4. `/api/health` keeps last attempted outcome and last complete verification separately, and marks the source check `FAILED` or `DEGRADED` rather than presenting a recent failure as healthy. It adds backward-compatible `lastVerifiedCheckAt` and `latestJobOutcome` fields.
5. Two existing test suites receive regressions for successful no-change verification, overdue verification and failed/degraded attempts.

## Important limitation and policy review

- `COMPLETED` currently means `lib/jobs.ts` considers all configured observation checks successful. Before production integration, confirm the current Sites implementation still maintains this invariant and that completion reflects a real provider check, not a recovery skip.
- Official observation age, frequency rules and model input coverage are **separate constraints**; this change must never resurrect genuinely outdated observations or bypass a withheld model state.
- If the 36h policy itself changes, review and version the source/model policy explicitly.
- The historical first edition establishes a baseline; no new edition or change event should be fabricated solely to show activity.
- The project still needs actual autonomous scheduling, proof of persisted readback, user-facing `/es/estado-datos` clarity and permitted browser QA.

## Review and verification checklist

- [ ] Compare with the *current* owner-private Site source, not just the older GitHub mirror.
- [x] GitHub Actions run [#38702263402](https://github.com/JimBLogic/brangecycle/actions/runs/38702263402): Node 24, frozen pnpm install, typecheck PASS, lint PASS, 70/70 tests PASS, production build PASS. This does not validate latest Sites source.
- [ ] Validate SQL against actual D1 and isolated SQLite (including a failed latest attempt with an older complete run).
- [ ] Confirm 48h after a content-unchanged successful check the score follows verification + input freshness rather than immutable edition time.
- [ ] Confirm 48h with no successful check is overdue and the score is withheld under the configured 36h policy.
- [ ] Confirm a recent FAILED/DEGRADED attempt is never reported as a fully successful verification.
- [ ] Confirm API JSON and SSR produce consistent score states for identical D1 evidence.
- [ ] Confirm no new edition, change event or edit to `committedAt` is generated merely to refresh health.
- [ ] Verify read traffic makes zero upstream requests and does not write to D1.
- [ ] Reconcile newer 78-test Site checkpoint and rerun the current full suite.
- [ ] Review data rights, scheduler, security and visual QA blockers independently.

**No GitHub merge, Site deployment, schedule activation, secret change or public publication is authorized by this PR.**

## Independence and read-consistency CI (2026-10-15)

- [GitHub Actions run #38704916784](https://github.com/JimBLogic/brangecycle/actions/runs/38704916784) **PASS**: 81/81 tests, strict TypeScript, lint (0 errors, 2 inherited vendor warnings), production build and offline independence guard.
- The guard scanned 65 runtime files and counted 8 checked-in local MIT/vendor module imports; zero external ABCM runtime dependencies found. Evidence: `evidence/ci-brangecycle-independence-20261015.json`.
- `lib/economics/engine.ts` is BrangeCycle's own model interface over the frozen local reference. `lib/economics/current-reading.ts` is the common verified-read projection for SSR, health, data, signal and MCP APIs.
- The Academy's former "ABCM" self-links now point to actual BrangeCycle methodology or Bitcoin sections, localized ES/EN.
- **NO hosted Sites deployment or D1 validation was performed.** GitHub is still behind the latest Site v1.1; do not merge/release this branch over that version. Autonomous ingestion is still unproven and access remains private.
