# Source diligence · G1

Canonical master SHA: `30476a06626f7b55cde7163d774ce6d25d42a988`; tree `5c572a8bdab3628694f93eb737dd61c53c3a87a9`. The repository connector supplied the ref and complete selected source files. The maintained source reports release 91, model `abcm-sites-7-ten-signal`, context `abcm-six-force-2`, schema `1.5.0`. The reference health GET reported release 91. None of its economic values seeded this product.

| Source | Decision | Destination / rationale | Evidence / parity |
|---|---|---|---|
| `app/api/data/route.ts` math | ADAPT | Pure `vendor/abcm/model.ts`; unchanged formulas, weights, readiness and regime thresholds | Frozen original segments; golden comparison against independently collected inputs and missing-input variants |
| series-quality / observation-integrity | KEEP / ADAPT wrapper | Original finite/date/history/ratio helpers; new strict ranges and period fields | Null, future date, units, same-date differences, withholding tests |
| bitcoin-consensus / timestamp | KEEP | Exact 2% consensus rule; explicit Kraken retrieval-time caveat | Divergence, duplicate venue, invalid quote tests |
| gold workbook parser | ADAPT | `lib/economics/gold.ts`; monthly World Bank identity | Monthly means and source dates; no daily LBMA substitution |
| providers / upstream / policy | REBUILD | Fixed allowlist, 32-call run budget, whole-body timeout, retry limits and ZIP-aware FRED parsing | Transport, rate-limit, invalid body and integration evidence |
| D1 runtime / recovery | REBUILD | Independent schema, immutable hashed editions, checks, vintages, fenced leases and atomic commit | Fresh migration, rollback, corruption recovery, backup/restore, fenced loser and 100-read tests |
| monitor.tsx | REBUILD | Focused SSR pages and client interactions; no per-visitor macro writes | Build/typecheck; browser QA remains BLOCKED |
| lessons / questions / library / quiz | ADAPT | Two tracks, 12 modules, 48 questions, 28 linked references; new UI and review-error flow | Count/answer-ID/shuffle checks; third-party works remain linked, not hosted |
| layout / SEO / local preferences | REBUILD | Reciprocal locale routes, private noindex, two BrangeCycle storage keys | Contract checks; deployed SSR/asset smoke recorded separately |
| QA/workflows/release v91 | ADAPT assertions | Independent evidence; original results remain historical only | No reuse of ABCM's production seed script |
| historical Flask/frontend packages | RETIRE | Not included in build or deployment | Dependency inventory is independent |

The original MIT notice is preserved at `vendor/abcm/LICENSE`, including the original `2025 [Your Name]` placeholder. No different holder is invented. That notice does not license provider data, cited books or trademarks.

Legacy risks deliberately excluded: display-label comparisons for monthly gold, public POST macro ingestion, initial client refetch duplicating SSR, zero-valued unavailable scores, ABCM canonical URLs and cross-domain storage migration. FRED transport paths and Cboe CDN paths are not claimed as independent producers.
