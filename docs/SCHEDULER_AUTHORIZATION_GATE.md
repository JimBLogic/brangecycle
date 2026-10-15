# BrangeCycle unattended checks — authorization and feasibility gate

**State on 2026-10-15:** scheduler **NOT PROVEN ACTIVE**. Work reported that its native task-linked attempt was blocked by the user's five-task quota. The private Site had only two preserved D1 jobs from 2026-10-13 at the time of that report. No new scheduler is activated by the Data Status patch.

## Do not confuse two independent tasks

**A. Monitoring / personal notification**
- One existing ChatGPT "QA projects" automation could periodically read the Site's private operational status if that connector is authorized.
- It can report missed checks, failures and old scores.
- Reading Site health is **not the same** as performing upstream collection or persisting new observations.
- Modifying an existing personal automation must preserve its previous scope and require appropriate authorization. Do not delete unrelated tasks.

**B. Actual data collection**
- A dedicated scheduled private writer must invoke the verified macro job, fetch real official data and save its result in BrangeCycle's own D1 database.
- Requirements: owner/private authentication; narrow scope; replay/idempotency; no long-lived user session cookies; provider rate budget; durable lease/fencing; persisted job outcome; readback evidence.
- A scheduler definition without a completed execution is NOT a working schedule.

## Option assessment (no new service enabled)

| Approach | Operational dependencies | Current disposition |
|---|---|---|
| Native Site-linked schedule | Supported scheduler, capacity, owner-only auth, runtime D1 binding | **BLOCKED** by reported five-task plan limit |
| Cloudflare Cron Worker | Authorized separate Worker, deployment access, safe access to BrangeCycle D1 and its private job endpoint | **UNVERIFIED**. Do not assume ChatGPT Sites' managed D1 bindings can be externally managed |
| GitHub Actions cron | Private repo Actions policy, execution minutes, secure authentication and authenticated private Site access | **UNVERIFIED**. GitHub's `GITHUB_TOKEN` does not automatically authenticate to a private ChatGPT Site |
| Move ingestion/storage to separately owned stack | Owner authorizes hosting/billing, Cloudflare account, secrets, migration/rollback, legal data rights | **OUT OF SCOPE** without explicit consent |

**Security:** Do not copy ChatGPT session cookies, email login tokens or Google OAuth credentials into repository secrets, Actions variables, logs or CI artifacts. Do not disable Sites authentication or expose `/api/jobs/check` unauthenticated. A server-to-server integration must use a supported scoped identity designed for this purpose.

## Proposed logical schedule when supported

- `12:00 Europe/Madrid`: primary source check.
- `18:00 Europe/Madrid`: conditional recovery only after a missed/failed primary.
- `09:00 Europe/Madrid`: last recovery opportunity if more than 24h since validated check.
- DST handling must be explicit. GitHub scheduled workloads can be delayed; don't promise wall-clock precision.
- Use job ID with date/slot and idempotent fencing. Retry maximum bounded and honor provider-specific limits.
- On every run: persist provider attempts, success/degraded/failure, old/new edition IDs, before/after events and output duration.

## Owner approvals needed before going further

1. Permission to use **private GitHub Actions runner minutes** for a one-off no-secret CI test, with billing safeguards to avoid paid overage; or supply an existing local Windows runner instead.
2. If the goal is real autonomous ingestion without consuming ChatGPT automation quota: select a supported service-to-service authentication path and authorized hosting arrangement. A personal account session secret is not acceptable.
3. Once Site/GitHub reconciliation and tests succeed, explicit owner authorization for a private deployment. A public deployment remains separately prohibited.

## Acceptance tests for any actual scheduler

1. Cloud scheduler invokes a protected writer with no owner interaction.
2. One run's D1 record carries a timestamp, status, request count and provider checks.
3. The score stays valid after a verified no-change job without rewriting the old economic edition.
4. A failed job displays degraded/failed status without reporting it as a successful check.
5. Read back via `/api/health` and the Spanish/English data-status views.
6. Monitor over multiple days; do not claim 30-day availability from one smoke test.

**Decision: NOT READY to turn on unattended tasks.** No new spending, credential access, task deletion or hosting changes have been authorized.
