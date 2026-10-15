# BrangeCycle — Independent Product and Data Contract

**Owner requirement:** BrangeCycle is inspired by and partly adapted from AustrianBusinessCycleMonitor (ABCM), but must **never require ABCM to be running**. BrangeCycle is not an ABCM mirror, public interface, or deployment alias.

**Scope of evidence:** Current private GitHub release candidate plus its isolated `fix/data-health-verification-20261015` review branch. The private ChatGPT Site has newer source changes and must be reconciled before publication or deployment.

## What independence means

| Layer | BrangeCycle must own | ABCM relationship | Current evidence |
|---|---|---|---|
| Identity & pages | BrangeCycle brand, ES/EN, routes and editorial voice | Historical inspiration only | BrangeCycle UI and repository; Academy links now point to BrangeCycle rather than ABCM |
| Model interface | Local `lib/economics/engine.ts` with explicit versioning | MIT-licensed, **checked-in** historical calculation baseline | `vendor/abcm/*` is a local snapshot; immutable golden segments under `tests/fixtures/` |
| Provider collection | Direct HTTPS allowlisted providers, bounded retries and validations | **No ABCM API, Site, GitHub repository or data export as an input** | `lib/economics/providers.ts`, offline guard and provider tests |
| Persistence | Separate D1 schema, editions, vintage history and fencing | **No ABCM D1, R2, secrets or cached production snapshots** | `db/schema.ts`, `db/store.ts`, independent migration and SQLite tests |
| Change intelligence | Local deterministic diff of BrangeCycle editions | No dependency on ABCM release dates | `lib/economics/changes.ts` + fixtures |
| Operations | BrangeCycle-only job history, independent scheduling and verifiable readback | No ABCM cron, runbook or automation reuse | Protected job available; **autonomous scheduler still BLOCKED/UNVERIFIED** |
| Hosting & deployment | Owner-private BrangeCycle Site, own release control | ABCM deployment is untouched | Private Site; **current GitHub source is older than the live v1.1 Site** |

## Non-negotiable engineering rules

1. **No remote ABCM at runtime:** Never call an ABCM domain, API, GitHub `raw` file, GraphQL service, webhook, database, or index as a source of observations. Never add ABCM as a package dependency or Git submodule.
2. **Local provenance is permitted and necessary:** MIT-licensed reference files live under `vendor/abcm` with their original attribution. These are *files in the BrangeCycle repository*, not a dependency on the ABCM service. Keep `vendor/abcm/LICENSE` in distributions as applicable.
3. **Separate product APIs:** BrangeCycle code should access the model through `lib/economics/engine.ts`, not by introducing new imports of ABCM project code. The frozen mathematical baseline must retain golden parity until BrangeCycle deliberately versions a new model policy.
4. **Independent inputs:** Economic and BTC providers must come from `lib/economics/providers.ts`'s audited hostname allowlist; provider requests should be demonstrably absent on ordinary SSR/GET pages.
5. **Independent state:** Database tables, migration files, snapshot IDs, content hashes, and provider-check history are managed by BrangeCycle. A GitHub commit and a D1 snapshot are different objects.
6. **Unattended collection is not established by passing tests:** A new schedule is operational only after a real authorized, authenticated execution writes a check result to BrangeCycle D1 and a read-only status route verifies it.
7. **Preserve ABCM unchanged:** No writes, PRs, Actions changes or deployments to `JimBLogic/AustrianBusinessCycleMonitor`. BrangeCycle readme/source citations are permissible.
8. **Preserve data licensing:** MIT source-code rights do not authorize redistribution of Bloomberg, Cboe, proprietary FRED series or other provider data. Keep commercial/download restrictions until verified.

## Automated independence checks

The local command is:

```bash
npm run check:independence
```

It scans active application/source code, checks package manifests, rejects external ABCM module/host references, checks the source-provider allowlist, blocks unreviewed Git submodules, verifies local license/golden-baseline files, and emits an offline JSON summary.

The command runs in the existing private GitHub Actions QA workflow alongside TypeScript, lint, tests and build. It requires **no ABCM availability, tokens or network**.

Tests in `tests/independence.test.mjs` include deliberately invalid ABCM endpoint, imported remote module, package dependency, unreviewed submodule and missing MIT notice fixtures. The normal release tests also execute local model parity without consulting ABCM.

This guard detects defined architecture regressions; it is a static scan, **not** a complete supply-chain audit, a license opinion, or proof of hosted execution.

## Technical debt / independence maturity

**Already independent by code:** product identity, provider hostnames, local calculations, own database schema and GitHub source history.

**Still incomplete:**
- Real unattended source verification independent from the owner's five personal ChatGPT automations.
- Current-version synchronization: older GitHub RC versus newer private Site v1.1; no one should deploy RC code directly.
- Provider failover health, external economics review, data-use licenses, D1 backup/restore and sustained operational monitoring.
- Browser/mobile QA that the private Sites controller presently cannot perform.

**Do not "solve" scheduling by adding an unauthenticated POST writer or storing ChatGPT login cookies in GitHub Actions.** If a supported private service-to-service integration is unavailable, leave the scheduler blocked and keep the data status truthful.

## Future model evolution

It is reasonable for BrangeCycle to introduce original indicators, weights, conditional explanations and revised interpretations **without modifying ABCM**. For each new economic model version:

- Fix a named BrangeCycle policy/model version and golden fixture.
- Preserve the pinned baseline and its attribution.
- Test old-versus-new scores on the same dated input set.
- Separate factual data changes from model-policy changes.
- Never rewrite historical editions in place.
- Publish methodology, evidence, and limits before promoting a new model to production.

**Owner-private review remains GO. Public release and automatic ingestion remain NO-GO until their separate gates pass.**

## Independence and read-consistency CI (2026-10-15)

- [GitHub Actions run #38704916784](https://github.com/JimBLogic/brangecycle/actions/runs/38704916784) **PASS**: 81/81 tests, strict TypeScript, lint (0 errors, 2 inherited vendor warnings), production build and offline independence guard.
- The guard scanned 65 runtime files and counted 8 checked-in local MIT/vendor module imports; zero external ABCM runtime dependencies found. Evidence: `evidence/ci-brangecycle-independence-20261015.json`.
- `lib/economics/engine.ts` is BrangeCycle's own model interface over the frozen local reference. `lib/economics/current-reading.ts` is the common verified-read projection for SSR, health, data, signal and MCP APIs.
- The Academy's former "ABCM" self-links now point to actual BrangeCycle methodology or Bitcoin sections, localized ES/EN.
- **NO hosted Sites deployment or D1 validation was performed.** GitHub is still behind the latest Site v1.1; do not merge/release this branch over that version. Autonomous ingestion is still unproven and access remains private.
