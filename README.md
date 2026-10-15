# BrangeCycle · consolidated private GitHub release candidate

Bitcoin & macro cycles through an Austrian lens.

Understand the cycle. Question the narrative.

Independent Sites product. ABCM is a **historical, read-only MIT-licensed reference** pinned to `30476a06626f7b55cde7163d774ce6d25d42a988`. All archived code required at runtime is checked in under `vendor/abcm`; **no ABCM server, API, dataset, live GitHub checkout, database, identity, secret, scheduled job or deployment is required**. BrangeCycle has its own data providers, economic model interface, D1 history and release control. Read the independence contract at [`docs/INDEPENDENCE_CONTRACT.md`](docs/INDEPENDENCE_CONTRACT.md); see also `docs/SPECIFICATION.md`. Real unattended BrangeCycle scheduling remains a separately blocked feature.

## Architecture

Vinext/React SSR + a separately provisioned Sites D1 binding `DB`. `lib/economics` handles registry, validation, adapters and deterministic changes. `lib/economics/engine.ts` supplies BrangeCycle's own economic model interface; `vendor/abcm` is an offline, frozen, MIT-licensed calculation reference and not a runtime remote dependency. `db/store.ts` implements immutable snapshots, checks, vintages, leases, drafts and read operations. Browsers read stored results; GET and SSR never ingest upstream data.

Six main routes under both `/es/` and `/en/`: Overview, Cycle, Signals, Bitcoin, Briefs and Learn. Radar preferences are local, optional and bounded. Learning contains two tracks, twelve modules and forty-eight bilingual questions. No analytics, wallet, purchase or subscription integration is added.

## Sites handoff — authoritative GitHub candidate

All feature PRs [#2](https://github.com/JimBLogic/brangecycle/pull/2), [#3](https://github.com/JimBLogic/brangecycle/pull/3), and [#4](https://github.com/JimBLogic/brangecycle/pull/4) are now manually **merged into the single GitHub release branch** `release/brangecycle-0.1.0-rc.6`. The older release state is retained at `backup/release-rc6-pre-consolidation-20261015`.

**Sites remains a separate, NEWER private implementation. Do not deploy this GitHub tree wholesale.** Start at [the Sites porting playbook](docs/SITES_HANDOFF_PLAYBOOK.md), [the ready-to-use Sites/Work prompt](docs/SITES_WORK_IMPLEMENTATION_PROMPT.md) and [the machine-readable manifest](handoff/sites-integration-manifest.json). Verify the actual Sites source and back it up before migrating only compatible features.

This GitHub release now includes data-status source-verification fixes, independently authored Bitcoin Protocol Lab arithmetic and UI, CoinGecko's *mock-only* contract, provider-license research and automated portable handoff tests. It does NOT prove autonomous ingestion into hosted D1 or grant commercial API redistribution rights. Do not change `main` or ABCM.


Security patch review (integrated into private GitHub `release`, **not deployed to Sites**): [`docs/SECURITY_DEPENDENCIES_20261015.md`](docs/SECURITY_DEPENDENCIES_20261015.md). It tracks Node 24 Actions SHA pins, pnpm 11.28.5 candidate, a still-unpatched dev-only `braces` advisory and the requirement to verify the newer pnpm binary in Sites before any integration.

## Reproduce checks

Use Node 24 and the committed pnpm lockfile. Install through the Sites dependency helper or the workspace pnpm installer. Then run:

```
npm run check:independence
npm run check:handoff
npm run typecheck
npm run lint
npm test
npm run build
```

`npm test` uses an isolated SQLite adapter and the recorded independent provider sample in `evidence/source-sample.json`. Synthetic edge cases are confined to tests and are never imported into hosted D1. `node --import ./tests/loader.mjs scripts/collect-source-sample.mjs` records a fresh sample directly from providers. It does not read ABCM production APIs or D1.

Migrations are generated through `npm run db:generate`; committed SQL and metadata are immutable. Sites applies hosted migrations on private deployment. No schema changes occur in GET handlers.

## Read interfaces

* `/api/data`: lightweight edition, coverage and completed-check metadata; history excluded.
* `/api/signals/:slug`: bounded JSON history, date filters, offset/limit and ETag. CSV is disabled for SPX, VIX and Baa pending rights clearance.
* `/api/bitcoin`: last durable venue quote and separately computed age.
* `/api/changes`: typed, paginated events with optional verified snapshot baseline.
* `/api/health`: separate DB, observations, model, job and provider status, always `no-store`.
* `/rss/es`, `/rss/en`: reviewed articles only; valid empty feeds until editorial approval exists.

## Protected unattended operations

`POST /api/jobs/check` accepts only `{mode:"daily"}` or `{mode:"bitcoin"}`. `/mcp` exposes read/check tools to Sites automation. Both writers require the runtime setting `PRIVATE_JOBS_ENABLED=true` and the owner-private Sites access boundary. No arbitrary URL or input data can be passed by callers. Disable this setting and redesign write authorization before any future audience expansion.

Daily keys resolve Europe/Madrid with DST. Main checks run after noon; recovery slots skip a recent successful check. D1 holds expiring leases and increasing fencing tokens. Atomic guarded batches prevent competing publishers. Repeated checks without changed content preserve the prior edition hash and commit time.

## Release limits

See `docs/RELEASE_ASSESSMENT.md` and `docs/RUNBOOK.md`. Passing backend tests does not establish visual QA, physical-device accessibility, field CWV, uptime or commercial dataset rights. The Site must remain owner-private.


## Current private candidate

BrangeCycle `0.1.0-rc.6` adds original Alpine/orbital/globe brand art, native vector logos, bilingual social cards, filtered change history, shared read metadata and compressed-ETag/job-input regression fixes. `docs/RELEASE_ASSESSMENT.md` and `evidence/v7/hosted-smoke.json` hold the current results: 48 backend tests and 28 hosted HTTP groups pass. `docs/BRAND_ASSETS.md` lists actual image files and exact generation prompts. Browser, scheduling, full end-to-end latency and public-launch gates remain open. The GitHub destination is owner-controlled and private; review occurs on a draft release branch.

Private GitHub handoff: [draft PR #1](https://github.com/JimBLogic/brangecycle/pull/1). The 255-file initial import is verified in `evidence/github-import.json`; no implementation has been merged into main.

Brand/theme v3 corrects the joined coin + rangeCycle wordmark, both logo backgrounds and browser theme preference. Validation: 55 backend/render/theme tests, 35 asset checks and 40 source-color contrast checks pass. See `docs/BRAND_ASSETS.md`.
