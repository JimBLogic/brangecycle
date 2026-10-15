# BrangeCycle — Clark Moody clean-room benchmark & commercially future-proof API audit

**Date:** 2026-10-15  
**Status:** Technical/product due diligence; NOT a legal opinion, redistribution license, approval for sponsor content, new provider activation, or a current production guarantee.  
**Constraint:** No new spend; potential **Bitcoin-only sponsorship in the future**, rather than mandatory subscriptions.  
**Related:** `docs/BITCOIN_FIRST_DATA_STRATEGY.md` and `docs/BITCOIN_FIRST_EDITORIAL_CHARTER.md`.

## 1. What we can inspect and recreate lawfully

Reference:
- https://dashboard.clarkmoody.com/
- https://bitcoin.clarkmoody.com/tickers/
- Historical Tickers design explainer: https://bitcoin.clarkmoody.com/posts/announcing-tickers
- Bitcoin history/product index: https://bitcoin.clarkmoody.com/

**Observable behavior, not source ownership:** The currently indexed Dashboard publicly displays blocks, Bitcoin subsidy/supply, difficulty, fee rates, mempool, node sampling, Lightning public graph and Bitcoin price. Tickers exposes a trade-frequency selector, multi-market filters, exchange/currency selectors, on-chart trade visualization and donation/promotional links. A June 2017 article names Open Exchange Rates as the currency conversion source *then*, but this does not prove 2026 provider or transport decisions.

**Not verified and must not be guessed:** Clark Moody's present upstream API/provider list, non-public WebSocket endpoints, internal API schema, redistribution arrangements, repo/source license or trade-feed commercial rights. Public HTML or search results cannot establish a network trace of bundled JavaScript. No code, images, typography, exact card composition, assets or proprietary datasets were copied from Clark Moody.

**Clean-room rule:** Describe an observed feature in neutral, technology-independent acceptance criteria; independently write and test a new implementation from public Bitcoin protocol definitions or approved original providers. Compare expected high-level *behavior*, not source code. Keep brand, copy, interactions, design and product organization original. No reverse engineering around logins, paywalls, anti-bot protections, access controls, proprietary API keys or technical rate limits.

### Spain/EU legal note

`BOE` Spanish Copyright Law, RDL 1/1996, Article 100(3): https://www.boe.es/buscar/act.php?id=BOE-A-1996-8930 . The legitimate user may observe/study/test lawful software operation to understand underlying ideas and principles under the specified conditions. Directive 2009/24/EC Article 5(3): https://eur-lex.europa.eu/legal-content/EN/ALL/?uri=CELEX:32009L0024 . This **is not** a universal US-style "fair use" exemption for copying program expression, datasets, assets or contracts. Decompilation/interoperability rights are separately conditioned; not required by this project.

The platform operating agreement, API contractual access/volume rules, intellectual property, database rights and redistribution restrictions remain applicable. Sponsor-supported publication is **commercial use** for planning, even with free end-user access.

## 2. License, terms and access matrix (2026-10-15)

| Project/feed | Free experimental access? | Software/source license | Commercial public display or redistribution | Decision |
|---|---|---|---|---|
| Clark Moody dashboard/Tickers | Public pages visible | **Not found/verified** | **Not authorized/unknown** | **IDEAS ONLY:** do not use as data upstream or copy code |
| Bitcoin Core / Bitcoin consensus | Free self-hosted node; own operating/storage cost | Bitcoin Core **MIT** (https://github.com/bitcoin/bitcoin/blob/master/COPYING) | Own protocol calculations or own node observations do not depend on paid third-party market feeds; check other operational terms | **PREFER** deterministic fee/issuance and later authorized own-node indexing |
| Esplora (self-hosted) | Yes, if self-hosted | MIT software, subject to relevant notices; https://github.com/Blockstream/esplora | Self-produced network observations offer stronger control. Public blockstream.info service has its own limits; production API options may be paid. | **PREFER self-hosted long term; shared API only capped prototype** |
| mempool.space API | Public documented read endpoints, no general key for basic calls | AGPL-3.0 project; https://github.com/mempool/mempool | Open software ≠ unrestricted traffic/redistribution of the operator's API. 429/bans; sponsors/higher quotas may require contract | **CONDITIONAL**, low-frequency, rate-capped and credited; request commercial clarification |
| Kraken public market REST/WS | Keyless public market endpoints | Proprietary API/service | **Permission required** for specified non-personal commercial market-data uses; contact `marketdata@kraken.com`. https://docs-legacy.kraken.com/api/docs/guides/global-intro/ | **RED** for sponsored public raw live feeds until permission |
| Coinbase Exchange public market API | Developer docs, public market feed | Proprietary | Coinbase advertises **authorized redistribution partners**: https://www.coinbase.com/institutional/market-data | **RED / unclear** until permitted public display/reuse reviewed |
| Coin Metrics Community | Free, no API key | API specification/client licensing does not grant data rights; Community Creative Commons | Explicit **non-commercial** community data: https://github.com/coinmetrics/product-docs/blob/master/docs/access-our-data/api/README.md | **HOLD** for sponsored public use |
| Open Exchange Rates | Limited free personal/small projects | Proprietary FX feed | FAQ recommends **paid** plan for commercial/ad-funded app: https://openexchangerates.org/faq | **HOLD**; 2017 Clark Moody mention is not a suitable future business model |
| **ECB/ESCB own official statistics** | **Yes** via documented SDMX API | Source publications, not a generic codebase | **Free reuse including commercial**, **with attribution and published-data/metadata integrity**; excludes third-party data: https://www.ecb.europa.eu/stats/ecb_statistics/governance_and_quality_framework/html/usage_policy.en.html | **PREFER** for eligible FX and monetary statistics; indicate own derived calculations separately |
| FRED / FRED API and FRED-distributed third-party datasets | Public subsets, API key for documented API | API/services protected, dataset rights differ | T&Cs impose redistribution, storage/caching and third-party copyright conditions; https://fred.stlouisfed.org/docs/api/terms_of_use.html and https://fred.stlouisfed.org/legal | **RED for commercial and hosted D1 historical retention pending per-series legal review**, prioritize original publishers |
| Blockchain.com Charts API | Public documented chart API | API access rights distinct from metric/data license | Commercial hosted re-publication/archive terms **unverified**: https://www.blockchain.com/api/blockchain-api | **UNKNOWN**; avoid dependency if self-computed alternatives available |
| US government original economic releases | Many public; each agency/series differs | Agency-specific | **Review at individual publisher + individual series level**; do not assume an entire aggregator's feed licensed because the original statistic is factual | **CONDITIONAL** per dataset |

**Caution regarding FRED:** The existing BrangeCycle repo obtains observations from the public FRED graph CSV path and saves dated versions in its own D1. Whether a particular legal provision applies to the CSV delivery mechanism and each source series requires qualified review. This audit does **not** claim current infringement, but an eventual sponsor-funded/public release should not depend on unexamined storage and redistribution rights. Review the current T&Cs, API-vs-web-services scopes, metadata, specific agencies and official original endpoints. Preserve historical data until a lawful migration decision is made; no destructive changes authorized.

**Caution regarding mempool/Esplora:** Fetching publicly exposed content is not permission for unbounded requests, reverse-proxying a commercial public API or redistributing someone else's curated datasets. Self-hosting also incurs engineering, hardware, power and maintenance costs even if software licenses are free.

## 3. Feature-level clean-room map

| Observed inspiration | Our independently authored solution | Preconditions |
|---|---|---|
| Bitcoin subsidy / emitted monetary supply | `lib/bitcoin/protocol-lab.ts`: `subsidySats`, `scheduledIssuanceSatsThroughHeight`, `issuanceAtHeight` | Consensus schedule, accurate heights; explicit unspendable-genesis caveat |
| Halving countdown | Return **blocks until halving**, not pretend a deterministic calendar date | Verified chain height from an approved source / own node |
| Transaction fees / fee estimator | `feeCost(vbytes, satsPerVbyte)`, integer satoshi rounding up, user-supplied assumptions | Fee rate input can be manually entered; no provider or trade license needed |
| Data from block, mempool, fee API | `normalizeMempoolRead` with strict schema/date/units and optional fields | Capped, permitted provider adapter later; not activated now |
| Multiple observer tips | `compareTips`: new height/unchanged/lagging/hash disagreement | Never declare a reorg from one inconsistent snapshot |
| Multi-exchange trade visualizations | **Defer**. Sponsor-funded redisplay licenses are uncertain, and all-tick streaming adds little to macro-economic explanatory value | Opt-in market-data rights/architecture review |
| Discoverable per-metric methodology | Original explain/verify controls; separate measured values and Austrian/cypherpunk interpretations | Date/unit/source/limits for every KPI |
| User-selected market/timeframe filters | Small scoped controls for series/period and recorded data. Do not copy Tickers' panel arrangement | Only when historical data rights are cleared |
| Bitcoin economics context | Own issuance math + ECB original eligible monetary/FX series (future) + other reviewed official sources | Clean attribution, no raw licensed dashboard reproduction |

## 4. Original educational API already authored (NOT DEPLOYED)

- Read-only route: `GET /api/bitcoin/protocol-lab?height=840000&vbytes=141&sat_per_vb=2.5`.
- Computes block reward, cumulative *theoretical* issuance, epoch, blocks to halving, absolute transaction cost in satoshis/BTC.
- No HTTP requests to any exchange/node/provider, no D1 writes, no personal address/wallet input, no live prices and no guarantee of confirmation.
- Inputs are bounded and rejected if malformed or unrelated; POST returns HTTP 405.
- Signed/dated network observation **not** implied. The later mempool adapter is *only* a pure validator in this PR.
- Base release branch and private Site remain untouched; this is a separate isolated feature PR.

## 5. Recommended roadmap, exclusively free tools where allowed

### Phase A — now, private
- Peer-review protocol schedule against Bitcoin Core consensus rules and historical known heights.
- Test user-entered fee estimator without connecting to providers.
- Keep sponsor placeholders inactive and avoid new analytics trackers.
- No new third-party data collection, scheduled tasks or paid APIs.

### Phase B — after source/legal review
- Add a read-only, low-rate sample of network tip/mempool/fee **only where operator terms permit**, with explicit observed/fetched/verified timestamps and budget.
- Prefer a Bitcoin Core/Esplora owned node for consensus-relevant measurements.
- Build official ECB FX parser and source attribution, preserving raw published exchange-rate observation while differentiating derived BTC conversions.
- Ensure current BrangeCycle market quote sources have the necessary future display rights *before* enabling sponsor support.

### Phase C — after proven demand and separate owner approval
- One restrained Bitcoin-only sponsor, editorially separated from independent research. Explicit Spanish and English **"Patrocinado / Sponsored"** labeling.
- No sponsor access to user wallet data, analytics, index weights, provider rankings, source integrity or editorial corrections.
- No disguised financial product promotion, endorsements or affiliate links without disclosure; no subscription paywall required.
- No automatic marketing tags, third-party pixels, cookies or intrusive sponsored placements.
- No new service bills without explicit authorization and evidence of a zero-overage cap.

## 6. Approval checklist for any new data connection

1. Exact endpoint, official docs/owner, license/ToS URL and access date.
2. Is it *free to query*, *permitted to display*, *permitted to archive*, *permitted to export* and *permitted in sponsor-supported commercial context*? Five separate answers.
3. Read-only authorization and rate limits; no secret in frontend or GitHub.
4. Caching/TTL/downsampling and controlled GET behaviour, no provider fan-out.
5. Error handling 429/5xx, stale time, conflicting providers and database outages.
6. Golden calculation/regression fixtures, actual measurements and duplicate-event prevention.
7. Private deployment and D1 readback only after Site/GitHub source reconciliation.
8. Re-evaluate rights when product funding, scope, distribution or provider terms change.

**Publication decision:** Clean-room algorithms and isolated private review **GO**; adding unlicensed market feeds, hosted data redistribution, "live" claims or sponsor-funded public publication **NO-GO** until relevant rights/access/operation gates pass.
