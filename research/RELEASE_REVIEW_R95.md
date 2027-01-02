# R95 — prospective integrity release review

[Español](RELEASE_REVIEW_R95.es.md)

**Decision: NOT READY FOR LIVE ACTIVATION.** The consolidated review candidate builds on v91 and [R92](PROSPECTIVE_INTEGRITY_R92.md), [R93](SCALABLE_INTEGRITY_R93.md) and [R94](REAL_SURFACES_R94.md). These are research contracts, not production implementation or evidence of live integrity. The v91 public service and natural daily schedule remain unchanged. The SHA-256 digest describes exact stored bytes, not a signature, provider authenticity or investment accuracy.

## Release gates

| Gate | Required evidence | Stop condition |
|---|---|---|
| G0 Preparation | Exact main and candidate head, source manifest, reconcile the original Codex working tree when accessible, backup and restore rehearsal | Unexplained source difference or missing evidence |
| G1 Local qualification | Existing 10-stage offline gate and the separate prospective integrity runner below; EN/ES mobile journeys; previous asset inventory | Failed test, unavailable feature, source rights or unexpected data change |
| G2 Isolated staging | Explicit approval for separate hosted D1 staging; sanitized/synthetic rows; additive schema, measured representative bounds, restore/readback | Any unexpected write, unbounded resource use or partial schema |
| G3 Production-compatible writer | New reviewed integration atomically binds successful attempt, receipt and lease; unchanged checks keep their original anchor | Missing or ambiguous receipt, zero-row acknowledgement, invalid lease or unauthorized recovery |
| G4 Promotion | Separate authorization for code, schema and activation; publish with feature off initially; retain exact old assets; observe next natural Madrid closure | Missing closure, unexpected status, altered math/rights, missing evidence or inaccessible old tab |
| G5 Recovery | Readback of existing evidence and compatible application recovery; no retrospective reseal or timestamp-only downgrade | Cannot establish the exact state: freeze and forward-fix |

**Do not enable `BRANGE_R94_MODE=local-read-only` in production.** It deliberately suppresses collection and recovery mutations, and is not the final writer integration. The receipt writer remains an isolated specimen. No hourly/daily schedule change, provider request or live database mutation is part of R95.

## Rehearse locally

From the repository root, install the pinned toolchain and dependencies using the existing Linux/WSL instructions. Then:

```sh
(cd sites-current && npm run release:check)
node research/prospective-integrity/run-r95-gates.mjs
```

The second runner invokes the strict reader, SQLite writer, cross-language digest vectors, and local Miniflare/workerd D1 writer, scaling and actual HTTP surface harnesses. It deliberately cannot select a database or deploy. A green local run does not establish hosted D1, real browser continuity, physical device evidence, or production-ready status.

## Rollback is conditional, not destructive

Before activation or any prospective reservation/receipt: an authorized return to the last compatible application may be possible after a verified restore rehearsal, preserving existing data. Once a reservation, receipt or activation exists, never delete evidence, regenerate a receipt for a historical edition or return to a v91-only reader as if it certified marked content. Pause the prospective lane through a separately approved maintenance procedure, preserve all recorded evidence, and restore compatible fail-closed code or correct forward. Resume only after readback and independent review. Historic temporal observations must stay temporal.

## Browser continuity

Record the current release's exact old asset URLs and their bytes *before* any later promotion. Rebuilding with a matching URL alone is insufficient. Verify a fresh tab and an actually held pre-swap browser tab with at least one lazy feature never loaded. Test language navigation, Monitor, Comparison/simulator, console errors and response status/MIME. If an old asset cannot be retained, require an explicit tested refresh/expiry fallback; do not silently serve new bytes under the old path. Reference: [Next.js version skew](https://nextjs.org/docs/app/guides/self-hosting#version-skew).

### Recorded baseline, 2 January 2027

Independent public read-only repeat GET: 12/12 EN/ES routes and 40/40 current captured JS/CSS resources returned HTTP 200, with expected MIME and exact previously recorded SHA-256. The [frozen manifest](../verification/r95-v91-static-inventory-2027-01-02.json) is a baseline for the **next** comparison, not proof of a release swap. The eight paths missing during the earlier v90→v91 transition are recorded separately. No local browser executable was available; no held-tab transition was exercised. The offline comparator refuses missing, HTTP-error, MIME, byte-length, digest and malformed/duplicate manifest evidence:

```sh
node --test research/prospective-integrity/asset-retention.test.mjs
node research/prospective-integrity/asset-retention.mjs verification/r95-v91-static-inventory-2027-01-02.json AFTER_CAPTURE.json
```

A successful comparison covers only the captured assets, not lazy inventory completeness or old-tab functionality.

### New migration rehearsal

16 SQLite tests and 16 actual local D1 scenarios (26 checked groups) passed: seven forward statements and four rollback statements tested with interruption, full exact schema/table roundtrip, incomplete schema, unresolved writer, activation boundary and reserved/committed evidence. The separate witness is an **in-memory fixture**, not a durable external production control. Its real persistence and operator authorization remain release blockers. No data backfill or schema in the automatic migration path was added.

See [migration rehearsal](MIGRATION_REHEARSAL_R95.md).

Two additional SQLite backup API tests restore synthetic preactivation and marked database copies into fresh in-memory connections; exact SQL dump and `integrity_check` pass, and the restored activated copy still refuses destructive rollback. These are local disposable copies, not a hosted D1 backup/restore assessment.
