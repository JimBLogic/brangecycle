# BrangeCycle

Private development repository for JimBLogic’s Bitcoin and macro-cycle research product.

## Sites v74

The [BrangeCycle website](https://brangecycle.jimblogic.chatgpt.site) is served by Sites. Access to this GitHub repository remains private. The source checkout for this release is in [sites-current](sites-current/). The older draft branches are independent. Site deployment is a separate step from merging code.

The mirror includes the application, all public runtime assets, build configuration, pinned dependencies, database definitions, tests and their recorded source fixture. Original large design masters, downloadable asset copies, export archives and operational evidence other than the fixture remain in the versioned Sites repository. Historical handoff notes inside the snapshot describe earlier releases.

From `sites-current/`, use Node 24, install dependencies with the committed pnpm lockfile and run `npm run typecheck`, `npm run lint`, `npm test` and `npm run build`. These checks do not require changes to a hosted database.

## Release record

| Sites version | Source commit | Scope |
| --- | --- | --- |
| 73 | `a81be5f6c858f764220eacc827c2af685a973d17` | Previous production release and rollback target |
| 74 | `2ae38a768613530c87eecc8c83f1197be5784449` | Bilingual reading panels, mobile gestures and verified index breakdowns |

To roll back the website, redeploy saved Sites version 73. The matching GitHub mirror is preserved in `backup/sites-v73-20261223`. The pre-import GitHub main branch is preserved in `backup/main-before-sites-v74-20261223`. Neither operation requires resetting stored data.
