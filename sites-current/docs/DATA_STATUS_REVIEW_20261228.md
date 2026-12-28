# Data status review — 2026-12-28

## Production baseline

- Sites version 75, source `d43851b00a91d1e0738d919413e64af58d9fcadc`.
- Read-only HTTPS /api/health: AVAILABLE; edition and successful provider check both at 2026-12-28 04:02:40.411 UTC (05:02 in Menorca).
- Read-only /api/macro/data: public model `brange-public-beta-4`, score 51/100, 87% of original weight, 12/14 model inputs. The source health denominator is different: 15/16 public series healthy.
- Four series (BTC historical price, S&P 500, VIX and credit spread) are excluded by the existing redistribution policy. The missing credit-risk component is intentional. The Chicago manufacturing survey is retained but marked stale; no substitution for ISM PMI. A new check is not a new observation.
- No fresh collection was initiated. A public BTC reference is a separate observation, not a way to fill historical BTC data.

## Candidate

- Show whether the daily 05:00 Menorca verification window has actually completed, even when the previous successful check is less than 24 hours old.
- Add a five-way visible-series count: available, stale, retained, missing, not published. Counts sum to the catalog total, not the weight of the score. Preserve the individual links to original sources and distinguish a retained last-known-good observation from a healthy one.
- Show score coverage separately on the data-status page and link directly to the component breakdown.
- Bilingual ES/EN, responsive CSS, no new Javascript dependency or upstream request.
- No changes to the data model, source permissions, database migrations, scheduling, economic methodology, or private tools.

## Verification

- 282/282 automated tests passed, including counts for mixed data, retained fallback, and previous-window freshness.
- TypeScript typecheck passed.
- A release must preserve the read-only public paths and deployment audience. No claims of physical-device or live-provider verification beyond the observed baseline.

- ESLint passed.
