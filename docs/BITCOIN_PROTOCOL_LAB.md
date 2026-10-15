# Bitcoin Protocol Lab — offline arithmetic and research contract

**State:** isolated feature branch, NOT deployed to Sites or merged to `main`.  
**Design inspiration:** Clark Moody's comprehensible Bitcoin supply/halving/fees data, **not** its code or proprietary data.  
**Commercial resilience:** pure arithmetic, no paid APIs, no market data reuse, no user tracking.

## Purpose

BrangeCycle is Bitcoin-first, evidence-first. Basic Bitcoin mathematics should not depend on commercial feeds, undocumented dashboard endpoints or data providers. These tools independently implement publicly documented Bitcoin subsidy schedule rules and basic transaction-fee arithmetic.

Files:
- `lib/bitcoin/protocol-lab.ts`: independently authored issuance, halving, exact fee costs, validation of optional future mempool observations, tip-comparison states.
- `app/api/bitcoin/protocol-lab/route.ts`: safe read-only educational API with strict bounds.
- `tests/bitcoin-protocol-lab.test.mjs` and `tests/bitcoin-protocol-api.test.mjs`: replayable fixtures, invalid input and non-live-data checks.
- `docs/CLARK_MOODY_CLEAN_ROOM_RIGHTS_AUDIT.md`: commercial-usage due diligence, alternatives and legal gates.

## API usage — after authorized deployment only

```http
GET /api/bitcoin/protocol-lab?height=840000
GET /api/bitcoin/protocol-lab?vbytes=141&sat_per_vb=0.1
GET /api/bitcoin/protocol-lab?height=840000&vbytes=141&sat_per_vb=2.5
```

A deterministic JSON response identifies `kind=DETERMINISTIC_BITCOIN_ARITHMETIC`, version, inputs, calculated values, source-code provenance and explicit limitations.

No exchange price, BTC/USD quote, fee forecast, block state or wallet information is requested. No background job, D1 write, GitHub API call or paid provider is needed. Unsupported query parameters return HTTP 400; POST is forbidden (405).

### Mathematical exactness and limitations

**Subsidy:** `INITIAL_SUBSIDY_SATS >> floor(blockHeight / 210000)` up to the last non-zero epoch, after which subsidy is zero. Integer satoshis; golden test points include block 210,000, 420,000, 630,000 and 840,000.

**Cumulative subsidy:** sum all issuance per epoch through and including the selected height. **The theoretical total includes the genesis coinbase subsidy, which is unspendable.** This is NOT circulating supply, Bitcoin supply held by anyone, economically accessible Bitcoin or an estimate of lost coins.

**Halving countdown:** `nextHalvingHeight - selectedHeight` in BLOCKS ONLY. No exact clock-date promise; individual block intervals are stochastic and different tip observers can disagree.

**Transaction fee cost:** `ceil(userTransactionVbytes * userSatPerVbyte)` satoshis, exact integer arithmetic with rates supported to three decimals. Estimating transaction virtual size is the user's responsibility. This calculation does NOT guarantee mempool acceptance or inclusion at any time.

**Network snapshots:** `normalizeMempoolRead` takes a caller-provided observation from the documented mempool.space shape and rigorously checks height, 64-hex tip hash, timestamps, fee units, count/vsize and fee aggregate. It **does not** fetch mempool.space. Missing data remains null, not zero.

**Two tips:** `compareTips` separates unchanged / newer / older-lagging / same-height-different-hash. No algorithm calls it a confirmed chain reorganization without independent evidence.

## Execution without external permissions

Run after installing the locked dependencies:

```bash
npm run check:independence
npm run typecheck
npm run lint
npm test
npm run build
```

The exact same checks are performed by the isolated manual GitHub Actions CI workflow under the owner's verified $0 overage guard. No server or browser environment is required to execute the pure tool tests.

## Later extensions: explicit approval and rights review

1. Add a small client calculator UI (no image wall), input vbytes, custom sat/vB and derived fee in sats/BTC.
2. Show a verified live block height from approved **own Bitcoin Core node** or a low-rate documented provider, with source + observedAt + collectedAt.
3. Show fee suggestions only when publisher API usage, traffic ceilings, caching and future sponsorship rights are cleared; don't claim provider prices are financial recommendations.
4. Keep fast network samples separate from BrangeCycle's immutable macroeconomic D1 editions.
5. Add privacy-first optional node/self-hosted backend if ownership, operational security and hosting maintenance are approved.
6. Only integrate into newest private Site after it is reconciled with the stale GitHub branch. No merge or Site publish automatically.

## Attribution and IP

This code was authored specifically for BrangeCycle based on Bitcoin protocol parameters and original calculator requirements. It does not copy Clark Moody's JS/assets/data, mempool.space AGPL implementation or any third-party proprietary datasets.

Read `docs/CLARK_MOODY_CLEAN_ROOM_RIGHTS_AUDIT.md` before enabling additional market feeds. License review is provider-specific and needs reevaluation before accepting a sponsor.

**No new provider calls. No new costs. No automated data writer.**
