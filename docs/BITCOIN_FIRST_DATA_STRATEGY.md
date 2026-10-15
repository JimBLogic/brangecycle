# BrangeCycle — Bitcoin-first data strategy, Clark Moody benchmark

**Research date:** 2026-10-15  
**Status:** PRODUCT RESEARCH / IMPLEMENTATION PROPOSAL — **NOT** deployment authorization, subscription, provider integration, legal approval or a claim of real-time hosted operation.  
**Sources:** Only official website features, publicly documented APIs and the current BrangeCycle repository. Where a current license or provider mapping was not verifiable, mark UNKNOWN.

## North star

**Bitcoin first, macro context second, verification everywhere.** Not a generic "crypto markets" terminal, not a Clark Moody clone, not an aggressive maximalist evangelism page. Explain what Bitcoin's monetary and technical systems do, compare with macroeconomic facts, and show competing interpretations respectfully.

Reference products: [Clark Moody Dashboard](https://dashboard.clarkmoody.com/) and [Tickers](https://bitcoin.clarkmoody.com/tickers/). Clark Moody demonstrates a comprehensive one-page Bitcoin network dashboard and a separate tick-by-tick, multi-exchange view. Its [2017 Tickers announcement](https://bitcoin.clarkmoody.com/posts/announcing-tickers) expressly described market filtering and conversion via Open Exchange Rates at that time. **Current upstream APIs, redistribution agreements, source-code license and present-day Tickers conversion arrangement were not independently verified.** Do NOT scrape Clark Moody, call unofficial internal endpoints, copy its HTML/CSS/JS, iframe protected dashboards, or represent its data as BrangeCycle-owned.

The product insight to reuse is **information organization, provenance, optional density, user control and honest freshness**, NOT its code, proprietary feed, visual composition or branding.

## Current BrangeCycle baseline

- Owner-private Site + private GitHub repository.
- Direct official macro and BTC feeds in `lib/economics/providers.ts`; fixed provider hostname allowlist and bounded 32-request economic check.
- BTC venue consensus already checks Coinbase and Kraken; persisted quote layer is separate from immutable macroeconomic edition.
- Historical BTC series via Blockchain.com Charts.
- Separate D1 state, verifiable immutable editions, provider check records, event provenance and Bitcoin venue quotes.
- 10-signal / six-force Austrian business cycle research framework; macro context must remain available even when the product is explicitly Bitcoin-first.
- Data health/missing scheduler remains a release blocker; do not use another data source to hide stale collection.
- Repo is currently behind newer private Sites work. Do not deploy the older GitHub branch directly.

## Proposed priority stack

| Tier | User question | Metric | Source candidate | Display / suggested TTL | Warning |
|---|---|---|---|---|---|
| P0 | What is Bitcoin priced at? | BTC/USD and EUR indicative spot; sats per USD/EUR | Existing Coinbase/Kraken + verified FX only if needed | 15–60s **while user actively views**, with actual venue time | Venue quote is not executable consolidated price; no fabricated FX |
| P0 | Is the chain progressing? | Best block height, latest validated block hash, last-block timestamp, interval | Mempool REST, Blockstream Esplora or future own Bitcoin Core node | 30–90s while active; hash/height with source | Block counts vary during small reorgs and node lag |
| P0 | What will a transaction currently cost? | Recommended fee rate in sats/vB; mempool size/backlog | mempool.space public REST or own Bitcoin Core `estimatesmartfee` (units converted) | 30–120s while active, 5min background snapshot | Fee estimate is probabilistic, mempool is observer-specific |
| P0 | What has actually changed? | Latest successful Bitcoin check vs latest macro check, source last-observed time, type and age | BrangeCycle D1 checks/snapshots | Read-only on load | No source update and no source check must never be conflated |
| P1 | How does security change? | Difficulty, 2016-block retarget, estimated work / estimated network hashrate | mempool API or Bitcoin Core `getblockchaininfo`, `getnetworkhashps` | 10min–6h; block-height driven | Hashrate is estimated from block discovery, not directly observed |
| P1 | How much is issued? | Current subsidy, cumulative supply, blocks to halving, **estimated** halving date | Deterministic consensus rules + independently verified chain height | 10min / block tip | Estimates vary; maturity, provably unspendable and practical circulation differ |
| P1 | How are fees funding miners? | Recent fees as a % of subsidy+fees; rolling 1w/1m | mempool block/reward stats or independently computed chain data | Hourly / daily | Do not imply inevitable future security-budget outcome |
| P1 | What is visible about Lightning? | Public nodes, public channels and publicly announced capacity | mempool LN read APIs or self-hosted verified crawler | 6–24h | Does NOT measure total private capacity, liquidity or payment usage |
| P1 | What does Bitcoin reveal about money? | BTC supply vs USD money/credit, inflation and rates, gold/oil as contextual assets | BrangeCycle's current official macro providers | Daily check; monthly/quarterly **observations** as published | Comparisons are context, not a prediction or endorsement |
| P2 | Are there cross-venue dislocations? | Venue spread, median/consensus, detected outliers | Coinbase/Kraken optional third properly licensed spot venue | Optional 5–60s live view | Venue liquidity, funding and timestamps matter |
| P2 | Can we independently recompute network values? | Own Bitcoin Core / Esplora read-only verified node | Owner-authorized node infrastructure | Only after secure architecture/ops approval | NEVER expose Bitcoin Core RPC, wallet RPC, cookie or personal node address publicly |
| HOLD | More advanced on-chain valuation | Realized cap, MVRV, holder cohorts and price models | Coin Metrics Community candidate | Daily or slower | Community API is documented **non-commercial**; require rights review before monetized deployment |
| HOLD | Derivatives, options, liquidation heatmaps | Basis/funding/open interest | Licensed providers | Separate optional advanced layer | Cost/rights/method complexity; not core Bitcoin-first educational value |
| HOLD | Tick-by-tick multi-exchange trade tape | Individual fills and trade volumes | Public authenticated/unauthenticated venue WebSockets as allowed | Only open tab, short rolling buffer | No 24/7 streaming in D1 or unlicensed redistribution |

**Recommendation:** implement P0 with no more than ~4–6 visible primary readings. Keep P1 in expandable tabs "Red", "Dinero", "Minería", "Lightning", and historical BTC/macro comparisons. Do not recreate Clark Moody's dozens of modules above the fold.

## Candidate APIs: provenance and restrictions

### 1. mempool.space

Docs: https://mempool.space/docs/api/rest

Useful `GET`s: `/api/blocks/tip/height`, `/api/v1/fees/recommended`, `/api/mempool`, `/api/v1/difficulty-adjustment`, `/api/v1/mining/hashrate/:timePeriod`. No API key is documented for these public endpoints. The service explicitly enforces rates, can return 429, and may block excessive clients. Its software is AGPL-3.0: this DOES NOT mean public service redistribution/continuous scraping is automatically unrestricted. Re-check public service terms and rights before any production aggregation. Do not copy AGPL source into proprietary BrangeCycle without separate license review.

### 2. Blockstream Esplora

Docs: https://github.com/Blockstream/esplora/blob/master/API.md

Public `https://blockstream.info/api/` reads for chain tip, blocks and transactions; Esplora software MIT. Can self-host, which improves control and can improve privacy. API content/service and software-license terms are separate; don't treat public endpoint access as a promise of free production bandwidth.

### 3. Bitcoin Core

Reference: https://developer.bitcoin.org/reference/rpc/getblockchaininfo.html

Open-source consensus-verifying node software, not a third-party API subscription. Excellent long-term sovereignty anchor for independently validating chain height, difficulty and block hash. A public Site MUST NOT contact an owner's private node or expose credentials/network topology. Use a narrowly authorized private gateway only after security review.

### 4. Coinbase & Kraken venues

Coinbase documented live market-data WebSockets: https://help.coinbase.com/en/developer-platform/websocket-feeds/exchange; subscription limits: https://help.coinbase.com/en/exchange/managing-my-account/market-data-connections

Existing BrangeCycle implementation uses Coinbase public REST spot and Kraken ticker, with BTC venue consensus and quote timestamps. Keep this until rights, transport and hosting constraints are reviewed. Browser-side websocket requires explicit consideration of visitor IP privacy (the user's browser connects to an exchange), disconnect/visibility handling and venue redistribution licenses. Do not silently call it "real-time" when the last good quote is old.

### 5. Blockchain.com Charts

Existing BrangeCycle history provider. Docs: https://www.blockchain.com/es/explorer/api/charts_api

Use only documented endpoints/parameters. Historical statistics can be sampled and differ by provider. Free request access is NOT a generic license for wholesale public redistribution.

### 6. Coin Metrics Community

Docs: https://docs.coinmetrics.io/api/v4/ and https://github.com/coinmetrics/docs-website/blob/master/api.md

Community API public/no key, documented rate cap 10 requests/6 seconds/IP and **non-commercial** use. Licenses and metric coverage matter; don't embed as a mandatory source into a potentially monetized BrangeCycle without explicit clearance. Apache 2.0 seen on API spec/client is not a license grant for unrestricted network observations.

### Further candidates

- Bitnodes for reachable node estimates: operator sampling and ToS/API limit need separate verification; it cannot see all unreachable nodes.
- Lightning crawlers: public graph metrics exclude private/unannounced channels. Different crawler coverage can change statistics without changing the Bitcoin protocol itself.
- Official macro providers (FRED, BLS, US Treasury, World Bank) remain the macro-context backbone; BrangeCycle must never fetch ABCM as an upstream source.

## Engineering architecture: separate clock domains

Do not make the whole app poll every second or write to D1 on every trade.

```text
SOURCE APIs / optional Bitcoin Core
    |
    | Provider adapters + allowlist + budgets + signed/dated provenance
    |
    +--> PRICE / NETWORK LIVE READ VIEW: 15–120s TTL, bounded
    |       cache/edge transport subject to actual Sites capabilities
    |       optional direct browser WS opt-in only after privacy/rights check
    |
    +--> HOURLY/DAILY BTC SNAPSHOTS: validated aggregates written into
    |       BrangeCycle D1 through an authenticated scheduled writer
    |
    +--> OFFICIAL MACRO SERIES: scheduled independent ingestion based on
    |       provider publication cadence, immutable D1 editions, revisions
    |
    +--> EXISTING D1 EVENT MODEL: only material changes generate events,
            ordinary valid no-change checks generate job evidence
```

**Constraints:**
- Live quote and network state must never advance the macro model's `edition.committedAt` nor create a fake business-cycle event.
- Do not put every tick/trade in D1; a 5m/downsampled aggregate may be useful **only where storage rights permit**.
- On mobile/inactive tab, pause optional polling. Reconnect with backoff and source attribution; use cached last-known-good values clearly labeled STALE.
- Use *observed_at*, *fetched_at*, *validated_at*, *committed_at* and *next_expected_check* distinctly.
- Public read route cannot write to D1 or cause upstream fan-out.
- Do not use a persistent WebSocket in an environment that may not support durable connections; test Sites capabilities, pricing and runtime before choosing a design.
- Clearly show different refresh cadences: seconds/minutes for market/network, hours/days for BTC historical rollups and real release cadence for monthly/quarterly macro.
- P0 targets minimal new state: add provider adapters/validation in isolation, **not** an unreviewed new scheduler or migrations.
- Later scheduling still requires real autonomous proof; ChatGPT's five personal tasks should not be the sole economic ingestion engine.

## UX: serious and human

Opening view: latest verified BTC spot (with time, venue/consensus), latest verified block, mempool/fee range, and one succinct "What changed, what it means, how to verify" sentence. Everything else starts below the fold.

Navigation suggestions (adapt to existing routes; don't create redundant pages):
- **Bitcoin / En directo**: lean status and verification, not casino widgets.
- **Bitcoin / Red**: chain, mempool, mining, Lightning.
- **Ciclo / Macro**: independent historical economic series, current Austrian model coverage and competing interpretations.
- **Señales & Mi Radar**: compare snapshots and actual dated observations.
- **Aprender / Laboratorio**: Bitcoin protocol, cypherpunks, money/time preference, empirical economics and caveats.
- **Estado de datos**: exact provider, timestamps, update frequencies, errors, limits and scheduler status.

Progressive disclosure: every number can answer "what is it", "where from", "how computed", "how old", "what could make it misleading" and "verify source". Understated brand with dark/light themes, minimal orange, no new image wall. Optional tiny cypherpunk/terminal easter eggs in deep help content.

## DO NOT START THESE OPERATIONS UNTIL AUTHORIZED / VERIFIED

- Clone or scrape Clark Moody source/assets or connect to undocumented Clark Moody internal APIs.
- Replace existing Bitcoin consensus providers without comparing quotes/terms.
- Add any provider requiring payment, identity creation or secret disclosure.
- Open new public endpoints / write-capable health routes.
- Activate recurring paid GitHub Actions, Cloudflare Cron, direct user Bitcoin Core RPC or other infrastructure.
- Recompute historical economic editions from new models without versioning.
- Merge GitHub draft PR to main, synchronize the newer Site by overwrite, or publish it publicly.

## Evidence + acceptance for future P0

1. Provider-by-provider rights/access/redistribution status with terms URL, date and intended use.
2. Live P0 adapter mocked fixtures: 429, timeout, future timestamp, divergence, 0 confirmations, no tip, stale/incorrect units, source outage.
3. Confirm 0 upstream calls and 0 D1 writes from normal visitor GET; bounded provider requests by authorized refresh.
4. Verify BTC and macro independent clock domains; no quote-only false macro event.
5. Preserve last known good with clear STALE status and named venue/source.
6. Show independent observed and fetched time in ES/EN, unit correctness (BTC/sats, sat/vB, network hashes).
7. One private deployment and real provider readback ONLY after owner authorizes and GitHub/Sites reconcile.
8. No inferred financial advice and no claims of predicted returns or required buying behavior.

**Decision:** YES to inspiration and open documented APIs; NO to copying Clark Moody, claiming its internal API is free/open-source, or building a heavyweight tick streamer before dependable independent BrangeCycle operations.
