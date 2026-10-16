# Recovery capabilities — documented, not exercised

Assessment date: 2026-10-16. No production D1/Sites request, export, restore, deployment or credential provisioning is performed for this GitHub-only task.

| Surface | Actually available | Evidence / limitation |
|---|---|---|
| Native Sites versions | list_site_versions, get_site_version return saved IDs, source SHA and archive provenance; save_site_version records pushed source | Callable interfaces inspected; existing PR #9 includes a historical v22 reference |
| Native Sites application replay | deploy_private_site_version accepts an exact saved version for an owner-private Site | Production deployment capability, NOT an isolated preview or tested restore |
| Native Sites copying | No clone/duplicate/project-branch operation exposed by installed connector | Do not invent an isolated candidate from a production URL |
| Native Sites D1 | Bounded read_database_overview/read_database_table_rows | Not a SQL export, snapshot, clone, import or restore API |
| Native Sites runtime settings | Environment revision read/update tools exist | Revision metadata alone does not preserve secret values or restore DB state |
| Direct Cloudflare account | D1 SQL export/import and Time Travel documented by provider | No account credential, actual database identifier, plan/permissions or project restore verified here |

An application archive is not a database backup. Replaying an old application version can still encounter migrated/current data. No current-D1 restore drill is claimed.

Cloudflare's documented SQL export and import could support an isolated recovery drill **only if an authorized operator has direct access to the correct database and a separate restore target**. No export should be written to Git, public assets or ordinary CI artifacts. Export can block database requests and has virtual-table/numeric-precision limitations. Assess those against the actual schema before use; do not delete production tables to bypass an export limitation.

A future authorized operator procedure is: identify exact source DB and access/plan; choose a maintenance window; obtain a protected SQL export and checksum; import into an explicitly separate disposable local or remote target; compare schema, counts, edition pointers and provenance without logging private payloads; run the isolated application with writers disabled; document a successful read and recovery drill. These are unexecuted requirements, not an available native Sites clone.

Cloudflare Time Travel can restore an existing database to an earlier bookmark. It overwrites that database in place and cancels in-flight queries. The documentation explicitly says Time Travel does not yet clone/fork databases. Retention depends on the account plan; this project's plan is unverified. Therefore Time Travel alone is not an isolated restore environment.

Provider command families documented (not run):
- wrangler d1 export: remote SQL export.
- wrangler d1 execute --file: SQL import; explicit local/remote target selection is essential.
- wrangler d1 time-travel info: current/historical bookmark.
- wrangler d1 time-travel restore: destructive in-place restore.

No command using production IDs, secrets or data is committed. A deploy/recovery decision requires project-specific evidence, separate authorization and actual isolation. The present GitHub work is safe to review without claiming those gates are cleared.

Primary references:
- [Cloudflare import/export](https://developers.cloudflare.com/d1/best-practices/import-export-data/)
- [Wrangler D1 commands](https://developers.cloudflare.com/d1/wrangler-commands/)
- [Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/)
- [D1 SQL export API](https://developers.cloudflare.com/api/resources/d1/subresources/database/methods/export/)
- [Untouched PR #9 recovery reference](https://github.com/JimBLogic/brangecycle/pull/9)
