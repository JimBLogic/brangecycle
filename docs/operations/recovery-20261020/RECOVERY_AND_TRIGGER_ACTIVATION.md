# BrangeCycle source recovery and unattended trigger activation

## Actual recovery — 20 October 2026

The existing owner-private writer was executed at 06:04 UTC (08:04 Madrid).
No validation threshold, economic formula, private audience or ABCM resource was
changed. The run consulted providers and completed 13 upstream requests. All
20 observation checks were validated, with model coverage 12/14 and usable
weight 0.85. Treasury's independent debt-to-penny enrichment timed out; that
failure remains visible rather than being declared healthy.

- Run: `daily:2026-10-20:recovery-morning:brangecycle-0.1.0-rc.6`
- Completed: `2026-10-20T06:04:55.667Z`
- Durable edition: `bc-c9a8f64883be6bc4a0d04c51`
- Edition hash: `c9a8f64883be6bc4a0d04c51e2bb0418d41c60176fffd43847dcf80e613590f6`
- Source state: `RECENT`; model view: `PROVISIONAL`, replacing `OVERDUE` /
  `WITHHELD` after an actual source check, not a label change.
- Native Sites D1 reads independently confirmed `latest_pointer` and the
  `COMPLETED` `job_runs` row with `expected=20`, `validated=20`, `complete=true`.
- Hosted Site remains v22, source `78a7224fc921dd2e04fa5a97c210b3236f500338`.

The JSON proof alongside this document records repeated read/idempotency and
private-boundary assertions without credentials. This operational evidence is
for the hosted implementation, not a claim that the divergent GitHub candidate
has been deployed or that its pending integration gates are closed.

## The recurring fault is not yet closed

The production writer works. No autonomous trigger is currently provisioned.
Manual recovery alone will not prevent sources from becoming overdue again.
No personal ChatGPT automation was enabled or changed: the owner's requirement
is independent ingestion, preserving the existing personal tasks.

The exposed Sites controls support linked cloud tasks but do not expose a
Cloudflare Cron Trigger or a durable non-personal service identity for an
external scheduler. Plugin discovery returned no Cloudflare integration and
the runtime contains only PRIVATE_JOBS_ENABLED, not hosting credentials. Do not
export the short-lived Sites authoring bearer to GitHub Actions or put it into
source, a task prompt or a workflow secret.

## Exact hosting action prepared

The operator of the existing Sites-managed Worker must attach the cron fragment
to that Worker, preserving its existing private dispatch and the SAME bound D1.
The fragment is not a complete Wrangler configuration and must not be deployed
as a separate Worker. A different personal Cloudflare account cannot be assumed
to own this Worker or its database.

The existing `build/sites-worker.ts` exports `scheduled()`, which calls
`lib/scheduled-ingestion.ts` with the directly bound DB. The proposed hourly UTC
trigger is filtered by the application to 09:00, 12:00 and 18:00 Europe/Madrid.
Other hours perform no provider or D1 work; the handler uses the event's
scheduled time and the existing fenced/idempotent job pipeline. Recovery skips
a recent successful collection. Morning/noon/evening conversions are handled
by the existing Madrid timezone code, including DST.

After activation, record the actual trigger configuration and operator-confirmed
Worker identity. Exercise the scheduled handler through that authorized runtime,
read the completed run/provider checks in D1, then compare `/api/health`,
`/api/status`, `/api/data` and `/es/estado-datos`. Confirm an unattended run, a
same-content verification, partial-provider failures and immutable recovery.
Only then claim autonomous scheduling is active and gather the seven daily
cycles required before promoting ingestion/persistence changes into ABCM.

Reference: https://developers.cloudflare.com/workers/configuration/cron-triggers/
