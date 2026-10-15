# Phase IV operational candidate — 15 October 2026

See DATA_OPERATIONS_RUNBOOK.md, DATA_STATUS_EXPLAINED.md and TWO_DAY_SILENCE_ROOT_CAUSE.md. 98 automated tests pass, typecheck passes, lint has zero errors and two unchanged vendor warnings. Private runtime v19 deployed: 9 operational HTTP checks plus all 16 visual-baseline HTTP checks PASS. A real manual intake made 15 requests, validated 20 series and saved edition bc-851cad5feec29d62328b28ab; native D1 readback confirms 3 jobs, 2 editions and 17 events. Autonomous ingestion is not proven. Autonomous scheduling is BLOCKED_PENDING_HOST_TRIGGER; weekly QA supervises only. Earlier counts below are historical.

# Maintainer runbook

## Keep this candidate private

The native Sites owner-private operation enforces the access boundary. Do not expand audience while `PRIVATE_JOBS_ENABLED=true`; that flag is a second guard, not a substitute for platform authentication. Credentials come from Sites at execution time and are sent only to this Site. They never belong in source, automation prompts, archives, logs or screenshots.

## Source failure or late scheduler

1. Read `/api/health`; distinguish last completed check, latest edition, observation age and model status.
2. A warning begins at 18 hours since the last completed check; more than 24 hours is an operational incident. Successful HTTP does not prove new or valid observations.
3. Inspect provider checks and the job row. Retry only through the protected private writer. Deferred `Retry-After` is a future retry, not a reason to loop requests.
4. Retain the previous edition with original observation dates. A failed provider check overlays OLD/STALE status; it does not invent a new edition.
5. At more than 36 hours of edition age, withdraw the current score. Historical observations and methodology remain readable.

## Model and data correctness

Never adjust weights to improve a historical fit. Freeze a new model version, compare against the reference and classify its change as policy. World Bank gold remains monthly mean USD/troy ounce; Chicago manufacturing remains regional; nominal-minus-observed-inflation remains an ex-post proxy. Treasury daily debt is in USD billions, quarterly GFDEBTN in USD millions. Align date and units before arithmetic.

The observation tables preserve detected vintages. Earlier unobserved official vintages are unavailable; do not reconstruct them. Snapshots retain full series and revisions, so historical evidence survives new releases. Historical revision events contain before/after values and linked editions.

## Backup and restoration

Export this Site's own D1 data through supported Sites read/export capabilities before substantial schema changes. Preserve all nine tables, SQL migration metadata, version and hashes. `evidence/v5` contains an export of this Site’s actual hosted database and an isolated restore check. A restore into hosted Cloudflare D1 remains unverified. Validate exported edition hashes after restoring into a new private database, then verify pointers, jobs, vintages and drafts. Never restore ABCM D1 into BrangeCycle.

Code rollback selects a previously saved private version. It must remain forward-compatible with additive DB migrations. Do not replay migrations already applied or destructively roll back tables. Pause jobs with `PRIVATE_JOBS_ENABLED=false` if necessary; readonly historical access remains independent.

## Scheduling and monitoring

The requested logical plan is 12:00 Europe/Madrid with conditional recovery at 18:00 and 09:00. Native scheduling was attempted but blocked by the five-task plan limit. Until capacity is available, only protected on-demand jobs run. Native schedules must be linked to the Site, and a cloud run must obtain its own access and demonstrate a persisted check/readback before claiming unattended readiness. Creation alone is not proof of execution. Independent hourly uptime monitoring and delivery must be confirmed separately; no external paid monitor is provisioned.

The per-run provider request ceiling is 32. Conditional recovery reduces calls after a successful main check. BTC checks share a 60-second cache/lease; visitors never invoke them. Private candidate quotes therefore are not represented as live prices. Per-provider terms and commercial redistribution rights remain a public-launch gate.

## Editorial release

Material changes may create DRAFT records; drafts stay out of feeds. To support public editorial publication, add and test an owner-reviewed publishing workflow, immutable article routes and correction revisions. Do not flip DRAFT to REVIEWED through raw SQL as an unattended shortcut.

## Future public release

Close all blockers in the release assessment, rerun hosted and browser validation, clear provider/brand/privacy rights, add public-write authorization, confirm restore and independent monitoring, and obtain explicit public-publication authorization. A passing day-one smoke is not a month of uptime evidence.

## Read profiling and brand assets

`/api/data` now shares the edition, provider-check and completed-run read view across Store instances for up to 20 seconds; commits invalidate it locally. Isolates can retain their own view for that TTL. Health obtains fresh provider/run metadata and is never cached by the client. Its response clock is distinct from source freshness. JSON data retains a 30-second private client cache and ETags. Server-Timing exposes read, validation/encoding and app handler duration; app timing stops at headers and excludes private dispatcher/network and streamed body. It is not a full D1 query profiler or a field Core Web Vitals measure.

Run `node scripts/profile-private-reads.mjs evidence/read-profile-after.json` and provide current private access only through hidden stdin as prompted. Compare the empty robots route with data at concurrency 1, 10 and 100; never place the access token in shell arguments or a file.

The changes endpoint supports whitelisted type, series and observed-event dates, with `hasMore`, bounded pagination and a real baseline. Event dates can refer to old periods under revision. `docs/BRAND_ASSETS.md` identifies the generated masters, native vector logos, byte budgets and exact prompts. Artwork is never a measured chart.
