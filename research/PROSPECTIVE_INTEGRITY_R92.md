# BrangeCycle — prospective edition integrity (R92 research candidate)

[Español](PROSPECTIVE_INTEGRITY_R92.es.md)

**Status:** isolated research prototype, not a production release or automatic migration. Base: GitHub main `ed36143d3172fd1b12329f261d1aa9b1779458ed` / published Sites v91. The earlier Codex run reported a local contract commit `74a8738`; it was not available from the remote repository, so this is an independent continuation, not a cherry-pick or claim that its 1,260 browser assertions / 16 local D1 checks were rerun here.

## What changes and why

R91 verifies a unique native snapshot reference and chronological coherence. It cannot authenticate the actual saved content: equal timestamps do not identify bytes. The new proposal binds a receipt to an exact raw snapshot row, without retrospectively upgrading R91 receipts or changing scores, series, weights, historical data or scheduling.

```mermaid
flowchart TD
  A[Fresh provider check] --> B[Exact snapshot row]
  B --> C[Versioned SHA-256 digest]
  C --> D[Transactional receipt]
  D --> E{Read the exact row}
  E -->|Matches receipt and clocks| F[Content-bound stored edition]
  E -->|No match or unknown| G[Withhold verification]
  H[Pre-activation receipt] --> I[Temporal evidence only]
  I -->|Edition has prospective mark| G
```

| Evidence | What it establishes | What it does not establish |
|---|---|---|
| Legacy temporal | Unique row reference and valid clocks | Exact content integrity |
| Prospective content-bound | The eight exact stored fields and receipt agree | Independent provider authenticity or correctness of the economic model |
| Unverified | Evidence is absent, invalid, unreadable or incomplete | A zero score, a negative economic signal, or a request to collect |
| Derived/recovered view | A transformation of documented input | Identity with the raw hashed row |

## Exact content contract

The versioned domain and fixed-order tuple include the native identifier, requested/created UTC timestamps, refresh mode, regime, and the original scores, metrics and provenance JSON text. Do not parse and reserialize those strings before calculating the digest. SHA-256 is an integrity digest, not a signature. Explicitly bound and validate text, reject malformed Unicode and noncanonical identity/timestamps. Never export private raw series as part of a public proof.

On publication, record and read back the exact persisted row. On an unchanged check, retain its existing content anchor; do not mint a different digest for the same marked edition. An explicitly activated prospective lane requires proof for new successful attempts; missing/invalid proof or reserved state cannot silently fall back to a timestamp-only receipt. Historical legacy receipts remain labelled temporal only.

## Transaction and reader requirements

- The final receipt, successful attempt status and lease release require one guarded transaction. A zero-row update is not success. Preconditions must be checked inside the same transaction, not only in application code. An earlier row or predecessor cannot change between verification and commitment.
- No backfill or schema rollback after the first reservation/activation without a separately reviewed migration. The prototype migrations remain outside the automatically applied Drizzle directory.
- All public readers must share a captured exact-edition identity: reliability calendar, freshness, current edition, recovery and health, including Home/Monitor and data/export comparisons. Do not let a prior legacy receipt certify a marked edition. A bounded query that does not establish completeness returns unverified.
- Recovery may add earlier observations; a receipt for one stored row cannot certify that merged view. Show it as derived, or withhold the content-bound claim.
- Unchanged is a successful later check of an unchanged stored edition, not a newly published observation. Freshness uses the existing 36-hour policy, independently of digest consistency.

## Promotion gates

Before activation: local deterministic contract vectors; SQLite + local workerd/D1 transactional tests; valid publication and unchanged controls; fail-closed missing and inconsistent evidence; exact decimals and current formula/history regression; route/SSR consistency in EN/ES and at phone widths; zero production ingestion during QA; verify deployment and asset retention; separate approval for hosted D1 migration and rollout. A fresh natural closure later establishes live evidence; local tests alone cannot.

Local reference: [R91 proof boundary](../sites-current/lib/durable-refresh-proof.ts) · [existing legacy consistency tests](../sites-current/tests/legacy-receipt-consistency.test.mjs). Transaction semantics: [Cloudflare D1 batch documentation](https://developers.cloudflare.com/d1/worker-api/d1-database/#batch).

## Handoff boundary

This prototype does not activate the new schema, replace the v91 live proof path or attest previous native content. Compare with the original Codex working tree when it becomes accessible; merge the better guarded implementation only after independent tests and a versioned schema review.

## Local results — 2 January 2027

| Gate | Result |
|---|---:|
| Unchanged R91 baseline (Node) | 526/526 |
| Candidate Node suite | 553/553 (27 added: 12 React SSR + 15 projection) |
| Strict reader contract (separate Node/SQLite) | 14/14 |
| Writer transaction specimen (Python SQLite) | 34/34 |
| Local workerd/D1 (actual batch and reader/projection) | 15/15 |
| Cross-runtime SHA-256 envelope | 120 valid + 10 invalid cases agree |
| Mobile browser geometry, live routes and hosted D1 | NOT TESTED |

The first D1 test run failed its positive controls with **maximum expression depth 100**. A negative case passing because the query itself could not execute was deliberately not counted as a valid result. Balanced AND subtrees retain every predicate while reducing expression depth; the final local D1 run requires a constraint rollback and compares the entire fixture state after each rejected batch. Maximum SQL statement parameters: 66. D1 tests include a valid first post-activation check of a legacy row, two competing batches, predecessor mutation, zero-row update simulation, and exact readback/projection. No provider requests or production writes.

The follow-up captures attempt clocks, exact row and receipt/activation markers in **one bounded SQL statement per attempt**, rechecks the attempt list, rejects inconsistent repeated raw rows, and separately retains the count of earlier temporal receipts without letting them certify a marked edition. A newer manual attempt disables the simulated recovery proof precondition. It is not a single database-wide snapshot or real recovery authorization. A 1.9 MB raw UTF-8 per-row threshold reserves headroom below D1's 2,000,000-byte row limit; the 8 MB aggregate threshold limits admitted processing (a rejected extra row may already have been materialized, so it is not a network-I/O cap). See [D1 limits](https://developers.cloudflare.com/d1/platform/limits/). The original receipt may still attest its earlier captured bytes; a fresh capture is required to make a present claim.

The prototype also rejects duplicate decoded JSON keys, escaped lone surrogates and non-finite decoded numbers, before sealing. Browser geometry could not run here: the managed Chromium binary was unavailable and the official Playwright download returned HTTP 403. React SSR and source-level accessibility controls passed, not physical or live mobile QA.

**Remaining integration:** integrate the atomic per-attempt capture and establish a coherent database-wide read snapshot for the full calendar; refine hosted request budgets; wire the writer into the live snapshot and lease flow with a separately approved schema; distinguish temporal historic reporting from current content eligibility; inspect the actual persisted row before any recovered merge; compare the independent candidate against Codex's original local files when available. The four projected consumer states are verified in the isolated adapter, not routed through live Home/Monitor/health/recovery endpoints.

Reproduce from repository root:

```sh
node --test research/prospective-integrity/reader/tests/prospective-snapshot-proof.test.mjs
(cd research/prospective-integrity/writer && python3 -B -m unittest -v)
node research/prospective-integrity/cross-language.mjs
(cd sites-current && npm run install:ci && npm test && npm run typecheck)
(cd sites-current && node research/prospective-integrity/d1-workerd.mjs)
```

The D1 harness uses the repository's pinned Wrangler/Miniflare/esbuild and a disposable Worker; all D1 content is fabricated. Python's standard-library `zoneinfo` needs the Europe/Madrid timezone database (on Windows, install the standard `tzdata` package if it is absent). Use WSL/Debian for the existing pinned Sites dependency installer. See machine-readable [validation evidence](../verification/r92-prospective-research-2027-01-02.json).
