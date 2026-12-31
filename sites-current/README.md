# BrangeCycle

**Bitcoin & macro cycles through an Austrian lens.**

Understand the cycle. Question the narrative.

[Public beta (ES)](https://brangecycle.jimblogic.chatgpt.site/es/) · [English](https://brangecycle.jimblogic.chatgpt.site/en/) · [Data status](https://brangecycle.jimblogic.chatgpt.site/es/estado-datos) · [Method](https://brangecycle.jimblogic.chatgpt.site/es/metodo)

Independent educational research, not a financial recommendation or a calibrated recession probability. The public beta retains the audited ten-signal weights and 70% coverage floor. It recomputes inputs from a server-side allowlist: restricted S&P 500, VIX, Baa spread and historical BTC series are not redistributed. The separately saved CoinLore quote is a reference, not a replacement for BTC history.

## Start here

| Question | View |
| --- | --- |
| What changed, and when? | [Overview](https://brangecycle.jimblogic.chatgpt.site/es/) — compare dated editions, see the baseline actually used. |
| Why does the index have that value? | [Cycle](https://brangecycle.jimblogic.chatgpt.site/es/ciclo) — signal contributions, coverage and methodology. |
| Are the sources and daily checks reliable? | [Data status](https://brangecycle.jimblogic.chatgpt.site/es/estado-datos#reliability) — daily windows and observation coverage separately. |
| How would the model read earlier economic periods? | [Historical lab](https://brangecycle.jimblogic.chatgpt.site/es/laboratorio-historico) — 323 retrospective cutoffs, with explicit coverage and missing scores. |
| How can I inspect the data? | [Signals](https://brangecycle.jimblogic.chatgpt.site/es/senales) and [Macro monitor](https://brangecycle.jimblogic.chatgpt.site/es/monitor-macro). |
| How can I learn and reproduce? | [Learn](https://brangecycle.jimblogic.chatgpt.site/es/aprender), [Method](https://brangecycle.jimblogic.chatgpt.site/es/metodo), [current review](docs/RELIABILITY_REVIEW_20261228.md). |

## Data and architecture

- Vinext/React SSR with a BrangeCycle-specific Sites D1 binding (DB). The native macro collector is authoritative. ABCM is a versioned historical/transition reference, not the current job's database.
- Immutable native economic editions are distinct from daily attempts, source verification times and Bitcoin reference quotes. No new edition is needed for an unchanged successful check.
- Public visitors read persisted observations. The legacy transition path may retain a locally saved ABCM edition, but does not query ABCM during native outage. Normal native readback does not initiate provider collection. The historical lab independently reuses the nine local checksum-addressed archive files.
- Owner-only fixed-shape job interfaces use persisted lease and retry controls. Public visitors cannot trigger collection. Scheduled execution and proof of observed completion are separate matters.
- The publication variant is `brange-public-beta-4`; private-model results must not be used as if they were public results. Historic snapshots are projections at their original cutoff, not current readings.

## Reproduce checks

Use Node 24 and the committed pnpm lockfile. Install through the Sites dependency helper or `npm run install:ci`, then:

```sh
npm run typecheck
npm run lint
npm test
npm run history:check
python3 scripts/verify-historical-lab.py
python3 scripts/test-verify-historical-lab.py
npm run build
```

The historical verifier regression suite executes 21 test methods covering 23 cases in both ordinary and optimized Python (46 subprocess runs) using temporary copies, without altering recorded data. See the [complete nine-stage release gate](docs/RELEASE_GATE.md) for reproduction and scope. Tests use isolated SQLite, captured samples and synthetic edge cases. They do not update hosted D1. [Historical lab protocol and limits](docs/HISTORICAL_LAB_20261228.md). For active rules see [public beta](docs/PUBLIC_BETA.md), [data-state definitions](docs/DATA_STATUS_EXPLAINED.md), [latest evidence contract](docs/RELIABILITY_REVIEW_20261228.md). Earlier release documents and `release-manifest.json` are historical evidence of the private release candidate, not present-day operational status.

## Public read interfaces

- `/api/health`: native availability, edition and source-verification timestamps.
- `/api/reliability`: last 28 Madrid 05:00 windows; verified published/unchanged, incomplete, unrecorded and pending.
- `/api/macro/data`: permission-filtered native observations and public model.
- `/api/data`: lightweight permission-filtered edition metadata; current responses are not stored by HTTP caches.
- `/api/signals/:slug`: bounded public histories, responsive charts and original source links. Unpinned current reads use no-store; pinned historical reads retain archive cache policy.
- `/api/bitcoin-reference`: separately saved, attributed CoinLore reference; no live feed. The legacy spot endpoints remain withheld.
- `/api/reading`: date-selected comparisons; no invented edition on missing days.
- `/api/compare`, `/api/snapshots/:id`, `/api/changes`: explicit archive/comparison paths.
- `/rss/es`, `/rss/en`: editorial feeds, not automatic publication of every change.

[Current-edition coherence (EN)](docs/CURRENT_EDITION_COHERENCE.md) · [Coherencia de la edición actual (ES)](docs/CURRENT_EDITION_COHERENCE.es.md).

[Comparison navigation (EN)](docs/COMPARISON_NAVIGATION.md) · [Navegación del comparador (ES)](docs/COMPARISON_NAVIGATION.es.md).

[Calculation windows and actual reference periods (EN)](docs/TRANSFORMATION_PERIODS.md) · [Ventanas de cálculo y periodos reales de referencia (ES)](docs/TRANSFORMATION_PERIODS.es.md).

[Source metadata and release vintages (EN)](docs/SOURCE_METADATA.md) · [Metadatos de fuentes y ediciones de origen (ES)](docs/SOURCE_METADATA.es.md).

The public GitHub development repository mirrors Sites under `sites-current/`. Repository visibility does not grant data redistribution rights. Copy changes deliberately and confirm blob hashes; keep historical evidence and previous code intact. The published Site and its data runtime are independent of GitHub. See [source reconciliation](docs/GITHUB_SITES_RECONCILIATION.md).
