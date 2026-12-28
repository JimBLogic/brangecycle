# BrangeCycle
Private development repository for JimBLogic’s Bitcoin and macro-cycle research product. [Public beta](https://brangecycle.jimblogic.chatgpt.site).

## Sites v77
The application is mirrored in [sites-current](sites-current/); the [source manifest](sites-current/SOURCE_SYNC_MANIFEST.json) enumerates 746 source files by Git blob hash. v77 source `787f33e6631cf1599eb3c2aa83dbc2677fc561fe`. Earlier versions are retained in Git and Sites. The repository is private; the deployed beta is public.

- [28-day reliability](https://brangecycle.jimblogic.chatgpt.site/es/estado-datos#reliability): 21 verified closes, 18 before 06:00, consecutive streak 3.
- [Comparison and evidence](https://brangecycle.jimblogic.chatgpt.site/es/): prior public score recalculated under one model at the historic cutoff. Dec 21 historic reconstruction 50/100 at 87%, not the older 44 at 73%.
- 299/299 tests, typecheck, lint, Worker build; public 51/100, 87%, 16,241 observations unchanged. No new collection.
- [Full review](sites-current/docs/RELIABILITY_REVIEW_20261228.md).

Reproduce with Node 24, pinned pnpm lockfile and the commands in [Sites source README](sites-current/README.md). Historical v76 immediate rollback source `098f887aca5a66a88e9b8945eedefcb7f8af25cf` is retained; no data restoration required.
