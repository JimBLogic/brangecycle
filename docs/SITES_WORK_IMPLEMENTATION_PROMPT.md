# @Sites / ChatGPT Work — BRANGECYCLE PRIVATE INTEGRATION HANDOFF

Work **only** on the existing owner-private Site: https://brangecycle.jimblogic.chatgpt.site/ . Do not create a new Site, switch to public access, merge/push to GitHub `main`, or modify ABCM.

**Primary goal:** integrate the independent, CI-tested BrangeCycle Bitcoin Protocol Lab and data-health improvements into the **LATEST** private Site with premium, very smooth ES/EN UX and ZERO regressions. Use GitHub feature code as a reference, NOT as a replacement for current Site source.

## Repository and change sequence

Canonical private repo: https://github.com/JimBLogic/brangecycle

**One consolidated GitHub reference branch (already manually merged):** `release/brangecycle-0.1.0-rc.6`. Its initial integration merge is `a73fcd9948ba3446a23a6c8d38c835c20b46405f`; inspect the latest branch HEAD for follow-up handoff/CI documentation updates. Historical [PR #2](https://github.com/JimBLogic/brangecycle/pull/2), [PR #3](https://github.com/JimBLogic/brangecycle/pull/3) and [PR #4](https://github.com/JimBLogic/brangecycle/pull/4) are **all merged**, so do not merge them a second time.

The previous GitHub release backup is `backup/release-rc6-pre-consolidation-20261015`. Do not confuse it with a backup of the current private Site.

Source documentation:
- `docs/SITES_HANDOFF_PLAYBOOK.md`: detailed porting, testing, rollback and constraints.
- `handoff/sites-integration-manifest.json`: machine-readable file groups/acceptance criteria.
- `docs/CLARK_MOODY_CLEAN_ROOM_RIGHTS_AUDIT.md`: legal/technical research, not a license or authorization.
- `docs/COINGECKO_FREE_COMMERCIAL_REVIEW.md`: optional CoinGecko rights to clarify before activation.
- `docs/BITCOIN_FIRST_EDITORIAL_CHARTER.md`: editorial identity.

**First action MUST be reconciling versions, not implementing UI.** Verify actual latest Site source and deployment, inventory which release-branch features are already present, and note feature/file conflicts. Save/verify a rollback baseline. The GitHub source is older than the Site v1.1 and cannot safely replace it wholesale.

## Product character

Bitcoin FIRST, evidence ALWAYS: professional research, Austrian economics (Menger, Mises, Hayek, modern debates incl. Saifedean Ammous) and cypherpunk lineage (Chaum, Back/Hashcash, Finney/RPOW, Dai, Szabo). Not dogmatic/maximalist, no trading calls or financial advice. Quiet witty easter eggs, minimal premium black/white/graphite/orange. Preserve current mountain, planet, citadels, tiny Gondor in About, lean pages, 160ms theme + reduced-motion accessibility, 124 conditional score interpretations and v1.1 charts/provenance.

## TOOLCHAIN SECURITY GATE (included in the October 2026 GitHub release; NOT in Sites)

Read `docs/SECURITY_DEPENDENCIES_20261015.md` and `evidence/security-audit-20261015.json` before adjusting dependencies. This candidate pins **pnpm 11.28.5**, SHA-pinned GitHub Actions running Node 24, a zero-waiver production security audit, signed-registry package checks, and one disclosed unpatched dev-only `braces` advisory (GHSA-vfj7-8cjw-p6xm). These safeguards are **GitHub tested**, not yet validated against Sites' managed image. In particular, old Sites runtime helpers may still bundle pnpm **11.25.0**. Before porting the changed `packageManager` or `scripts/install-pnpm.sh`, confirm Sites supplies 11.28.5 or a separately supported safe bootstrap. If it does not, leave Sites' working toolchain unchanged and report `TOOLCHAIN_UPGRADE_BLOCKED`. Never silently use an old binary or old cache while claiming it was upgraded. No new paid service or public deployment.

## Implementation steps

1. **P0 DATA TRUTH:** port/fix the distinction among a job attempted, fully verified sources, unchanged data, saved economic edition and event. Do not withdraw a model solely because the immutable edition is >36h old after a newer valid no-change check; independently withhold genuinely stale observations. Fail/partial/zero-request checks never establish success. Show this truth in `/es/estado-datos` and `/en/data-status`. Keep D1 read-only routes free from ingestion and preserve immutable snapshots.

2. **P1 PORTABLE BITCOIN LAB:** selectively port `lib/bitcoin/protocol-lab.ts`, `app/api/bitcoin/protocol-lab/route.ts`, `components/bitcoin-protocol-lab.tsx` and **ONLY** `.bc-lab` CSS from the consolidated release branch into the existing latest Site implementation. Put `<BitcoinProtocolLab locale={locale}/>` in its current Bitcoin page without replacing that page's newer layout. Show historically labeled block height, theoretical subsidy, blocks until next halving, fee cost from user-entered vbytes/rate. Inputs local only; no upstream API, D1, wallet data or fake live quotes. Elegant, small footprint, accessible, responsive and bilingual.

3. **P2 OPTIONAL PROVIDER CONTRACT:** port `lib/bitcoin/reference-quotes.ts` as pure CoinGecko JSON parser only if compatible. **NO CoinGecko API call, account key, public raw proxy, D1 long-term retention, scheduler or sponsor launch** until separate source terms/permission and rate limits are explicitly resolved. Keep network tip/fee providers likewise *mock only* until authorized. Do not incorporate Clark Moody scripts or its undocumented endpoints.

4. **SCHEDULING:** independently investigate a supported protected private scheduler; do not depend on ChatGPT's 5 personal automations for actual ingestion. Do not expose write endpoints, steal session cookies, create paid Cloudflare resources or assume GitHub Actions can authenticate to the private Site. If scheduling remains blocked, display it honestly and don't manufacture change events. Only claim autonomous when a real no-change or new-data job writes verifiable D1 evidence and readback is demonstrated.

5. **QA:** repeat current Site tests, typecheck, lint, build, private HTTP checks and supported ES/EN mobile/light/dark browser inspection. Do not invent browser QA if Sites controller unavailable. Show proof (test numbers, version, edition/job IDs, real source attempts, API output, fees/supply golden fixtures). Preserve charts/CSV/score and the visual identity. Do not deploy stale GitHub checkout over newer Site.

## Non-negotiables

- Existing private Site and user content survive intact; no public publication.
- ABCM repository/runtime/database never touched. BrangeCycle computes from its own local MIT-attributed historical source and direct reviewed providers.
- No unapproved purchase, API key, credentials, hosted service, recurring billing, affiliate pixel or third-party analytics.
- No sponsor influencing methodology or upstream status. Future possible Bitcoin-only sponsorship must be clearly labeled.
- No `main` merge, no PR auto-merge.
- No claims that a data check occurred if it did not or that CoinGecko Demo automatically licenses sponsored use.

## Expected final report — Spanish

State separately: (a) exact private Site version and GitHub source compared, (b) which PR features were already present, new, skipped or blocked, (c) code integrated and private paths/QA evidence, (d) real D1 check and whether recurring ingestion works, (e) licensing/privacy limitations, (f) rollback state, (g) private GO / public NO-GO recommendation.

**The priority is an actually functional, responsive, clear BrangeCycle — not more feature volume.**
