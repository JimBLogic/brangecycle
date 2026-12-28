# BrangeCycle

Private development repository for JimBLogic’s Bitcoin and macro-cycle research product.

## Sites v76

The [BrangeCycle website](https://brangecycle.jimblogic.chatgpt.site) is served by Sites. Access to this GitHub repository remains private. The source checkout for this release is in [sites-current](sites-current/); [the source sync manifest](sites-current/SOURCE_SYNC_MANIFEST.json) enumerates 740 mirrored files by Git blob hash. The older draft branches are independent. Site deployment is a separate step from merging code.

The mirror includes the application, all public runtime assets, build configuration, pinned dependencies, database definitions, tests and their recorded source fixture. Original large design masters, downloadable asset copies, export archives and operational evidence other than the fixture remain in the versioned Sites repository. Historical handoff notes inside the snapshot describe earlier releases.

From `sites-current/`, use Node 24, install dependencies with the committed pnpm lockfile and run `npm run typecheck`, `npm run lint`, `npm test` and `npm run build`. These checks do not require changes to a hosted database.

## Release record

| Sites version | Source commit | Scope |
| --- | --- | --- |
| 73 | `a81be5f6c858f764220eacc827c2af685a973d17` | Previous production release and rollback target |
| 74 | `2ae38a768613530c87eecc8c83f1197be5784449` | Bilingual reading panels, mobile gestures and verified index breakdowns |
| 75 | `d43851b00a91d1e0738d919413e64af58d9fcadc` | Madrid-date edition comparison, simplified mobile navigation and reading depth |
| 76 | `098f887aca5a66a88e9b8945eedefcb7f8af25cf` | Daily verification window, series-status counts and separate index coverage |

### Verification — 2026-12-28

- 282/282 source tests, TypeScript, lint and production Worker build passed.
- v76 production deployed successfully; nine routes returned HTTP 200: ES/EN home, data status and macro monitor; ES Bitcoin; public health and macro data APIs.
- The four rendered series catalogues matched their summaries: 15 available, one stale, no retained or missing values, four restricted. The daily verification window was verified.
- Public score remained 51/100, 87% coverage, 16,241 observations; edition and successful provider check remained 04:02:40.411 UTC (05:02 Menorca). No new collection was triggered. Physical-device testing was not performed.
- [Data status review](sites-current/docs/DATA_STATUS_REVIEW_20261228.md).

To roll back the website, redeploy saved Sites version 75 (the immediate previous release) or a known earlier version. The v74 GitHub mirror remains in history at `430aefc7f9e4818be863518e73dd1d52dbbde0b4`; v73 is preserved in `backup/sites-v73-20261223`. The pre-import GitHub main branch is preserved in `backup/main-before-sites-v74-20261223`. Neither operation requires resetting stored data.
