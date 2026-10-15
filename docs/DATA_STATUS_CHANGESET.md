# Data Status & verification truthfulness — private draft patch

**Date:** 2026-10-15  
**Branch:** `fix/data-health-verification-20261015`  
**Draft PR:** https://github.com/JimBLogic/brangecycle/pull/2  
**Base:** `release/brangecycle-0.1.0-rc.6`  
**Deployment:** NOT DEPLOYED. The existing private Site has more recent v1.1/UI work.

## Problem explained in plain Spanish

- **Comprobar**: un job solicita datos a los proveedores. Puede terminar sin ningún dato nuevo.
- **Guardar una edición**: se crea cuando cambia el contenido económico verificable; la edición conserva su hash/fecha originales.
- **Registrar un cambio**: sólo ocurre cuando hay una diferencia rastreable respecto a otra edición.
- **No comprobar**: no es lo mismo que verificar que no hubo novedades.
- **Verificación completa**: requiere un job persistido como `COMPLETED`, peticiones upstream positivas y una edición válida enlazada.
- **Actualización automática**: sigue BLOQUEADA por falta de programación autorizada/activa. Guardar el Site no prueba que un scheduler esté ejecutándose.

En la primera ingesta se establece una edición de referencia; no hay un evento histórico anterior para comparar. Las series pueden contener observaciones históricas comparables aunque sólo exista esa primera edición.

## What the patch does

1. Adds a recent-success timestamp to the existing `Store.lastRun` query using a bounded scalar subquery. `COMPLETED` alone is not enough: require `upstream_requests > 0`, a non-null `snapshot_id` and a persisted completion timestamp.
2. Extends model verification up to the most recent fully successful check while preserving the immutable edition's original `committedAt`, `id` and `contentHash`. A failed/degraded run or a future timestamp cannot extend the score.
3. Distinguishes latest failed/degraded attempt from most recent valid verification on `/api/health` and overview SSR.
4. Ensures `/api/data`, signal JSON API, health JSON and SSR use the same freshness/observation checks.
5. Introduces **the read-only, bilingual Data Status UI** in `components/data-status.tsx`: scheduler state, last attempted check, last verified check, latest saved edition, comparison explanation, source check history, limited edition history, actual upsteam request count, D1 architecture and 20 indicators with dates.
6. Loads additional history **only** on `/es/estado-datos` / `/en/data-status` via two limited read queries. GET does not trigger provider jobs or D1 writes.
7. Handles unavailable D1 history separately from genuinely empty stored history: a database outage cannot be displayed as "there are no runs".
8. Adds responsive, restrained CSS under `.data-operations` without introducing images, client-side polling, trackers or new dependencies.

### D1 data stores

- `job_runs`: attempted/completed job outcomes, timestamps, recorded request count and unchanged flag.
- `provider_checks`: provider/series checks, errors, latency and provenance evidence.
- `editions`: immutable economic snapshot content and hashes.
- `latest_pointer`: current edition reference.
- `observation_vintages`: observations detected after collection began.
- `change_events`: source-backed differences between editions.
- `bitcoin_quotes`: separately observed Bitcoin venue quotes.
- `brief_revisions`: editorial drafts/revisions.
- `job_leases`: concurrency fencing.

The private GitHub repository is a source-code mirror, **not the live D1 database or a replacement for a scheduler**.

## Verification performed

### Executed in isolated local SQLite (PASS, 7 cases)

- Empty job history.
- A `COMPLETED` job with zero upstream requests: not verified.
- A genuine completed job with 12 requests and saved edition: verified.
- A later `DEGRADED` attempt: does not override last verified timestamp.
- A later `FAILED` attempt: retains old verification and reports failure.
- A completed job without an edition: not verified.
- A new real `COMPLETED` no-change check: refreshes `last_verified_at` without inventing a new edition.

### Tests added to the GitHub candidate (NOT YET EXECUTED as full project suite)

- `tests/operations.test.mjs`: pure recency/compare/payload/date classifiers.
- `tests/data-status-render.test.mjs`: bilingual SSR, missing jobs, valid no-change, failed last attempt, D1 unavailable and zero-call false success.
- Extensions to `tests/runtime.test.mjs` and `tests/economics.test.mjs`: D1 query, score freshness, future timestamp and baseline immutability.

**CI UPDATE (2026-10-15):** The authorized no-deployment GitHub Actions run [#38702263402](https://github.com/JimBLogic/brangecycle/actions/runs/38702263402) has **PASSED** with locked install, TypeScript, lint, all 70/70 offline tests (including React SSR), and a production build. First run #38701765182 found three errors; all three were corrected and verified in the second run. Evidence: `evidence/ci-github-offline-qa-20261015.json`. **Browser QA, private hosted D1 readback, latest Sites v1.1 reconciliation, actual billing overage and unattended scheduling remain unverified.**

## Review requirements before deployment

1. **CRITICAL:** synchronize with the **latest private Sites source** first. The older GitHub branch lacks the latest approved theme, assets, score interpretation and content changes. Never deploy the branch directly over the Site.
2. Confirm current Sites D1 schema and job `COMPLETED` contract still match; if the job payload or scheduler architecture changed, adapt the patch.
3. Run the full modern test suite, lint/typecheck/build and isolated SQLite checks in a supported runner. Pay attention to current app's `React` and TSX environment.
4. Perform private hosted HTTP readback with the existing owner authentication, not a public bypass. Validate the ES/EN pages, API data and snapshots share the same source edition.
5. Test with real benign no-change verification, missing verification, a failed latest run and a provider outage. Do not inject fabricated economic values into live D1.
6. Confirm browser/mobile and manual accessibility limitations under the current Sites skill; do not claim 78/16 historical Work tests also tested this GitHub patch.
7. Keep private access, brand imagery, 160ms theme, Gondor thumbnail and light/dark styling from the newer version intact.
8. Review alerting/scheduler options separately: **this patch does not activate any daily scheduling**, and should not require removing the owner's other five ChatGPT automations.

## Known limitations of this candidate

- The scheduler status in the current old GitHub source is explicitly `BLOCKED_PLAN_TASK_LIMIT`; the new UI reports it as disabled. This must be refreshed if an authorized scheduler is later activated.
- The summary lists at most eight runs and eight editions; it is intentionally not a full-history export. Older change events retain their own observation period, not necessarily their detection date.
- Not every upstream failure is equivalent to a missing indicator; alternative validated sources and per-series freshness are explained separately.
- Hosted performance may be dominated by the private Sites dispatcher, not D1; no end-to-end latency improvement is claimed.
- Commercial dataset rights, external economics validation, editorial review and public-launch authorization remain open.
- Merging to the GitHub release branch does **not** deploy to Sites automatically.

## Deployment decision

**GO for review of a private GitHub draft PR. NO-GO for merging into the newer Site, changing `main` or public publication until reconciliation and the full supported test matrix are completed.**

## Independence and read-consistency CI (2026-10-15)

- [GitHub Actions run #38704916784](https://github.com/JimBLogic/brangecycle/actions/runs/38704916784) **PASS**: 81/81 tests, strict TypeScript, lint (0 errors, 2 inherited vendor warnings), production build and offline independence guard.
- The guard scanned 65 runtime files and counted 8 checked-in local MIT/vendor module imports; zero external ABCM runtime dependencies found. Evidence: `evidence/ci-brangecycle-independence-20261015.json`.
- `lib/economics/engine.ts` is BrangeCycle's own model interface over the frozen local reference. `lib/economics/current-reading.ts` is the common verified-read projection for SSR, health, data, signal and MCP APIs.
- The Academy's former "ABCM" self-links now point to actual BrangeCycle methodology or Bitcoin sections, localized ES/EN.
- **NO hosted Sites deployment or D1 validation was performed.** GitHub is still behind the latest Site v1.1; do not merge/release this branch over that version. Autonomous ingestion is still unproven and access remains private.
