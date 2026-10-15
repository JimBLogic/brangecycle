# CoinGecko in BrangeCycle — free trial, licensing and replacement strategy

**Research date:** 2026-10-15. **Status:** evaluated for an optional BTC-only data adapter. NO CoinGecko API integration/registration/keys/payment/new background jobs are authorized by this document. Do not deploy on the latest private Site without source reconciliation.

## Product fit

CoinGecko can provide an aggregated **reference** BTC price across markets, as opposed to the per-venue Coinbase/Kraken readings currently in BrangeCycle. It could offer one API response for BTC/USD, BTC/EUR, market cap, 24-hour volume, 24-hour percentage change and update timestamp. CoinGecko is not a Bitcoin network consensus source; it cannot substitute for a validating Bitcoin full node or prove protocol-level observations.

Primary documented endpoint: `GET https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd,eur&include_market_cap=true&include_24hr_vol=true&include_24hr_change=true&include_last_updated_at=true` (illustrative only; NOT called). Official support: https://support.coingecko.com/articles/1183079640-i-only-want-crypto-prices-e-g-btc-price-how-can-i-do-this ; timestamp guidance https://support.coingecko.com/articles/7785031254-how-can-i-determine-if-the-pricing-data-for-the-coin-is-outdated-or-stale .

## Plans (check future updates)

- **Demo**: 0 USD/month, 10,000 calls/month, the current pricing page lists 100 calls/min, 60+ endpoints, data freshness from 60 seconds and **attribution required**. Account and private API key; no card. Source: https://www.coingecko.com/en/api/pricing ; key documentation: https://support.coingecko.com/articles/9471335603-user-guide-how-to-sign-up-for-coingecko-demo-api-and-generate-an-api-key .
- **Keyless public**: API may serve requests at a variable lower rate. Support page published 2026-10-02 says 5–15 calls/min: https://support.coingecko.com/articles/5125303456-what-is-the-rate-limit-for-coingecko-api-public-plan . Do not rely on keyless production uptime/rate limits.
- **Traffic budget**: one shared server-side refresh every 10 minutes = **4,320 calls in a 30-day month**; every 5 minutes = 8,640 calls/month, leaving little headroom. No per-visitor fan-out or per-chart polling. Calls count even when data unchanged or request errors, subject to provider metering.
- **No WebSocket on Demo**, according to current pricing. It is a sampled reference price, not a low-latency trade feed.

## Licensing and future Bitcoin-only sponsors — CONDITIONAL/UNCLEARED

The free plan's pricing grid shows **Attribution required** but **does not include the explicit "Commercial" license** shown for paid Basic/Analyst/Lite/Pro. Sources:
- https://www.coingecko.com/en/api/pricing
- https://support.coingecko.com/articles/1043089972-what-are-the-differences-between-commercial-and-custom-licenses
- https://www.coingecko.com/en/api_terms

Important nuance: current API Terms §4(1)(6–7) broadly describe the ability to charge for products incorporating the API and to show advertisements, **while §4(1)(1) explicitly conditions scope on the selected plan**. The pricing grid doesn't establish Demo commercial rights; these statements therefore should **not** be read as definitive authorization of sponsor-funded Demo reuse. Seek specific written permission for the intended eventual public website with Bitcoin-only sponsor placements, price display and API caching.

Commercial paid plans can permit use in proprietary apps with conspicuous attribution but **do not allow redistribution/syndication of raw API data**; custom rights for redistributing feeds may require Enterprise. "Displaying a price on our own site" and "operating a public raw-data API" are materially different use cases. See https://www.coingecko.com/en/api/enterprise/data-license .

Current API Terms also require visible **"Powered by CoinGecko"** attribution under §4(3), limit how data can be used around advertisements, and impose storage/caching conditions in §6: if stored, refresh cache at least every 24 hours, maintain appropriate security and delete data on contract termination except as permitted by law. **BrangeCycle's long-lived immutable D1 economic editions should NOT be automatically filled with CoinGecko raw data** without addressing rights and retention conflict. No assumptions about unrestricted CSV export of CoinGecko-derived histories.

This is a product/compliance assessment, NOT a legal opinion or a finding of infringement.

## Safe and swappable engineering design (future, if authorized)

`CoinGeckoBitcoinQuoteAdapter` should implement BrangeCycle's own `BitcoinQuoteSource` interface:
- Accept only `id=bitcoin`, `vs_currencies=usd,eur`, and documented flags.
- Store the API key in a server/Worker secret; never in browser, GitHub repo, URL logs or JS bundle. Prefer header `x-cg-demo-api-key` if account/endpoint supports it.
- Validate JSON shape, amounts, timestamps, stale age, unexpected zeros/null, mismatch across independent sources and FX timestamp.
- Mark values `AGGREGATED_REFERENCE`, not `EXECUTABLE_PRICE`; attribute to provider with source links.
- Use a shared 10-minute cache initially, only in a supported server-side/edge mechanism, subject to provider terms. Set a hard monthly budget <10k, 429 backoff, conditional unavailable state and no retries that blow budget.
- Do NOT modify BTC quotes on every macro refresh, macro edition content hashes or business cycle state; maintain independent update clocks.
- Keep existing Kraken/Coinbase as source candidates **only under their own redisplay rights**, not as implicit unrestricted commercial alternatives.
- Never expose CoinGecko's raw API to visitors through a redistribution proxy without appropriate rights; display a limited derived/attributed view if permitted.
- Long term: prefer own Bitcoin Core/Esplora observations for blocks/fees and separately licensed price/FX source. Provider failure must not make BrangeCycle itself unavailable.

## Decision

**GO:** offline JSON mock adapter, educational experiments, supplier comparison, rights/terms tracking.

**HOLD:** live integration into private owner Site until privacy, rate controls, source reconciliation and owner-controlled key setup are ready.

**NO-GO without written rights clarity:** sponsor-funded public dependence on Demo, raw feed syndication, durable CoinGecko data archives in D1, optional public CSV API reselling or claiming "real-time live" when the quote freshness is 60+ seconds.

**Zero current spending.** No API connection, key creation, Site deployment, GitHub merge or DB changes made.
