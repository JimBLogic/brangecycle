# Data operations — Phase IV, 15 October 2026

## Separate responsibilities
Weekly project QA is read-only supervision. Its original prompt and schedule are preserved; BrangeCycle checks are appended. Seguimiento unificado retains its original work. The dedicated personal ingestion task remains disabled. No personal task executes ingestion.

Autonomous ingestion is **BLOCKED_PENDING_HOST_TRIGGER**, not enabled. The existing owner-private protected writer can be exercised manually; this proves the pipeline, not autonomous execution.

## Scheduling capabilities investigated
- Sites: the exposed scheduler creates a linked ChatGPT task, so it does not satisfy independence from the five personal tasks. No native Cron provisioning control or supported hosting-manifest Cron field was found.
- Cloudflare: preferred architecture is an internal `scheduled()` event with direct `DB` binding, sharing `checkEconomy`, leases, idempotency, validation and commit logic. `build/sites-worker.ts` now exports the adapter. No network writer or embedded credential is needed. The hosting account must actually provision a trigger and grant access to the same existing D1; these controls are not exposed in this session. A source handler is NOT an active Cron Trigger.
- GitHub Actions: schedules run from the default branch. Current private draft PR must not be merged. More importantly, no supported persistent service identity for the private Sites dispatcher is available. A temporary authoring bearer must never be stored in Actions. No ineffective scheduled workflow or credential workaround was installed.

Primary documentation checked 2026-10-15:
https://developers.cloudflare.com/workers/configuration/cron-triggers/
https://developers.cloudflare.com/workers/runtime-apis/handlers/scheduled/
https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule

## Activation handoff, not yet executed
Hosting operator must expose a supported trigger on this deployed Worker (or an authorized service binding to the SAME D1). Suggested UTC Cron: `0 * * * *`; the adapter accepts only 09:00, 12:00 and 18:00 Europe/Madrid and handles DST. Main is noon; recovery skips a recent completed run. Out-of-window events perform no reads or fetches. Do not copy D1 to a separate unconnected database or silently move hosting.

After activation: record actual trigger ID/configuration, observe an unattended run, read D1 job/provider records, and compare `/api/status` plus `/es/estado-datos`. Only then change scheduler state from BLOCKED. Repeat with unchanged upstream content and failed providers. Do not claim a next-run time from a proposed schedule.

## Authorized manual verification
Obtain fresh private service access via Sites get_site, keep it in memory, and send it only to this exact Site origin in OAI-Sites-Authorization. POST `/api/jobs/check` with `{ "mode": "daily" }`. This existing writer requires owner-private dispatch, PRIVATE_JOBS_ENABLED=true, same-origin if Origin is supplied, and bounded fixed-shape input. Never expose it publicly. Read back `/api/status`, `/api/data` and D1 job/provider rows. Preserve evidence without credentials. Ordinary GETs must not fetch macro providers or write D1.

## Failure and persistence
Leases fence concurrent writes. Successful same-content runs persist provider checks and completed job metadata without another immutable edition or events. Failed/partial validation cannot refresh the successful-verification clock. An old edition is not automatically stale if sources were recently verified; source-specific age/coverage still apply. No automatic destructive retention is installed. D1 table counts are exposed; storage bytes are explicitly unknown. Historical backup/isolated restore evidence exists under evidence/v5; a current hosted disaster-recovery exercise remains unverified.
