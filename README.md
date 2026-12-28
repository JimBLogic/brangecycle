# BrangeCycle
Private development repository for JimBLogic’s Bitcoin and macro-cycle research product. [Public beta (ES)](https://brangecycle.jimblogic.chatgpt.site/es/) · [English](https://brangecycle.jimblogic.chatgpt.site/en/).

## Sites v78

The authoritative deployed application is mirrored in [sites-current](sites-current/); [the source sync manifest](sites-current/SOURCE_SYNC_MANIFEST.json) enumerates 749 files by Git blob hash. This repository remains private. The prior versions are retained in Git and Sites. No GitHub Actions ingestion or deployment has been enabled.

- [Reliability calendar](https://brangecycle.jimblogic.chatgpt.site/es/estado-datos#reliability): 21/28 durable closes, 18 before 06:00, consecutive streak 3; missing windows explicitly marked.
- [Historical weekly comparison](https://brangecycle.jimblogic.chatgpt.site/es/?compare=week#daily-brief-title): same-method reconstruction of Dec 21 = 50/100 at 87%, Dec 28 = 51/100 at 87%; exact change +1.08046 points. Switch language or use back/forward without losing the comparison.
- [Independent arithmetic reproduction](verification/README.md): 16/16 score outputs agree, 4/4 independent Python tests, stored public data fixture.
- [Source review](sites-current/docs/RELIABILITY_REVIEW_20261228.md) and [operational gaps](verification/operational-gaps-2026-12-28.md). [Bitcoin public reference](https://brangecycle.jimblogic.chatgpt.site/es/bitcoin) is distinct from withheld historical BTC data.

### Release record

| Sites version | Source commit | Scope |
|---|---|---|
| 73 | `a81be5f6c858f764220eacc827c2af685a973d17` | Independent Bitcoin reference |
| 74 | `2ae38a768613530c87eecc8c83f1197be5784449` | Bilingual reading panels and index breakdowns |
| 75 | `d43851b00a91d1e0738d919413e64af58d9fcadc` | Madrid-date edition comparison, mobile navigation |
| 76 | `098f887aca5a66a88e9b8945eedefcb7f8af25cf` | Daily verification window and catalog |
| 77 | `787f33e6631cf1599eb3c2aa83dbc2677fc561fe` | 28-day reliability and public historical reconstruction |
| 78 | `d492e0162ed6fa757845c27c677c27d096b07def` | Persistent comparison URL, weighted attribution and refined calendar |

### Verification 28 December 2026

304/304 source tests, TypeScript, lint and Worker build passed. 20 public routes returned HTTP 200; restricted old spot returned the expected unavailable 503. At desktop viewport 1363px, verified both languages, light/dark, no document overflow, calendar and underlying evidence; relative and custom comparison, direct links, back/forward and language preservation. Physical devices and mobile browser widths not verified in this pass. The independent public payload matched pre-deployment bytes exactly: SHA-256 `dc2cf152bbe4d99d679bde62efba311dff8a37fa473374d9d37044b6d78e849b`; 51/100, 87%, 16,241 observations. No fresh collection was initiated.

Reproduce from `sites-current/` with Node 24, pinned pnpm lockfile and `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`. The [Sites source README](sites-current/README.md) explains data boundaries. [Full live QA](verification/live-v78-checks.json) and independent [arithmetic](verification/arithmetic-2026-12-28.json) are separate repository-only evidence.

Rollback to saved Sites v77 or v76 if needed, without resetting stored data. Historic pre-import and v73 backups remain available. Native closure verification for the first day after the release remains pending.
