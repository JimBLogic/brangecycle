# Transitional shared data backend · 27 October 2026

> Historical architecture record, not the current runtime contract. Native BrangeCycle now reads its own durable storage. The former five-minute mutable shared-view cache is replaced by the [current-edition coherence policy](CURRENT_EDITION_COHERENCE.md) ([ES](CURRENT_EDITION_COHERENCE.es.md)). The original record below is preserved.

ABCM remains the collector. BrangeCycle consumes only GET of the fixed published ABCM `/api/data` endpoint. No ABCM source, workflows, secrets or storage is modified. BrangeCycle's existing private access policy is retained; no credential is forwarded upstream. There is no new scheduled task or independent provider ingestion.

## Runtime

`lib/shared-source.ts` validates the pinned 1.5.0 persisted-data schema, engine version, all 20 series, metric identifiers, latest/series agreement, ordered finite in-range observations, edition and observation dates, and explicit units. Gold's legacy freshness identifier and current monthly-mean health identifier are deliberately mapped. The upstream schema defines the remaining metric units; a future incompatible schema is rejected. Upstream scores are never copied: the frozen local model recalculates from validated raw series under BrangeCycle's existing freshness policy.

Reads of pages, data/signals APIs, health and the read MCP operation share the same resolver and five-minute per-isolate cache with in-flight deduplication. It may take up to five minutes after an ABCM update for another BrangeCycle navigation/API request to see it. Already-open pages require a reload. The resolver never POSTs ABCM, triggers provider collection or claims a new official publication merely because the page is visited.

A dedicated D1 `shared_source_editions` cache is created if absent. It stores validated normalized editions by economic content ID and retains the upstream edition timestamp, release, original observation/check dates and actual retrieval time. This is a durable read-through cache, not a second scheduled collector. Upserts of unchanged content do not add archive editions. No existing tables or historical local snapshots are migrated or deleted. Each new economic hash is retained; cache retention should be reviewed when consolidating projects.

If transport, schema validation or cache persistence fails, the resolver serves the previous durable valid shared edition, otherwise the validated local edition. It rejects older upstream editions. A prior observation dated later than ABCM is retained with its original verification/provenance; the UI and API disclose the retained keys. Existing local historical series are retained and overlapping upstream history supplies official revisions. Scores are withheld once the oldest available source verification exceeds 36 hours, preserving the existing verification gate. Economic freshness continues to use BrangeCycle's own thresholds.

The shared venue quote retains ABCM's observed timestamp and consensus attribution, with no invented individual venue readings; a newer local quote wins. Historical signal reads can resolve durable shared snapshot IDs. Existing local change archives, job history, RSS and reviewed briefs remain separate and explicitly labelled; shared reads generate no change events or editorial publication.

## Verification and scope

Tests cover actual schema/metric/unit mapping, malformed/missing/future/unsorted/out-of-range data, local newer observations, economic hash verification, GET-only requests without credentials, coalescing, durable cold-start fallback, edition rollback rejection, invalid response rejection, and honest local fallback. Full suite, typecheck and production build are required before private publication.

The source is public data already provided by ABCM; BrangeCycle remains private. Its private write jobs are unchanged and optional manual recovery. Its independent scheduler is still inactive. This change does not merge repositories or designate BrangeCycle official. Consolidation will require reviewing archival/change semantics, agreeing one schema/model policy, cutting over the collector, and then changing the official project identity.

Worker-to-Worker public fetch uses Cloudflare’s documented `global_fetch_strictly_public` compatibility flag in Vite/Wrangler configuration. This preserves public front-door routing and access checks for the fixed ABCM URL; it grants no private access.
