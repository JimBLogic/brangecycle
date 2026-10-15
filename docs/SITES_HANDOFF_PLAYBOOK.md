# BrangeCycle — PRIVATE SITES INTEGRATION PLAYBOOK (2026-10-15)

**Purpose:** Transfer independently tested BrangeCycle modules into the owner's **newer private Site source** with minimal regression risk. This is an implementation guide, not proof of deployment or permission to publish publicly.

**Canonical target:** The **actual, most recently saved private ChatGPT Site** `https://brangecycle.jimblogic.chatgpt.site/` with its later v1.1 functionality/design. The GitHub branches are **older-base candidates**, NOT replacements for the newer private Site.

**Consolidated GitHub review source (DO NOT MERGE to main):** `release/brangecycle-0.1.0-rc.6` at integration commit `a73fcd9948ba3446a23a6c8d38c835c20b46405f`, plus subsequent documentation/QA commits. All three feature PRs have already been merged manually into this single **GitHub-only** release candidate.

Historical audited PRs (merged, no longer separate deployment steps):
1. [PR #2](https://github.com/JimBLogic/brangecycle/pull/2) — integrity, data status, independent engine, read consistency; merged into release.
2. [PR #3](https://github.com/JimBLogic/brangecycle/pull/3) — original Bitcoin protocol math, read-only API, legal/clean-room research; merged into PR #2's source branch.
3. [PR #4](https://github.com/JimBLogic/brangecycle/pull/4) — portable ES/EN lab UI, offline CoinGecko adapter and integration tooling; merged into PR #3's branch.

**Pre-integration GitHub backup:** `backup/release-rc6-pre-consolidation-20261015` at `cb6063d3a968e01baf034695ee68786d8460280a`. This does NOT back up the newer private Site; back up that Site separately before any future Sites operations.

**Budget/security constraints:** no paid plans, no API keys in code/client, no modification of ABCM, no user automation deletion, no public write endpoints, no changes to `main`, no public site. Zero-cost GitHub Actions checks only under the owner's existing billing hard stop; never enlarge quotas.

## 0. START HERE: inspect and protect target private Site

Before editing:
1. Read the latest **Site source** and deployed private state. Do not assume GitHub equals it. Record actual Site revision and GitHub candidate SHAs.
2. Save/export a backup of the *current working Site* where the Sites tooling supports it; otherwise document inability and do not perform destructive replacements.
3. Inventory current pages, 160ms/reduced-motion theme, light/dark rendering, mountain/planet/citadels, small Gondor Easter egg, ES/EN, 124 conditional score interpretations, current macro model, source definitions and D1 tables.
4. Diff only the feature-relevant modules against the GitHub candidates. Prefer newer working Site data and layout structures when they disagree. Port tested algorithm functions and UI *into* the Site; NEVER redeploy the whole old GitHub checkout.
5. Determine if any PR feature is ALREADY present in latest Sites source. Skip duplicates; preserve newer or safer implementations.

**Hard blocker:** If current private Site source is unavailable, do not attempt a GitHub-to-Sites overwrite. Continue GitHub QA/handoff only and report exact blocker.

## 1. P0 — data source truthfulness first

Read the exact Site implementation, compare with:
- `db/store.ts`, `lib/operations.ts`, `lib/economics/integrity.ts`, `lib/economics/current-reading.ts`.
- `components/data-status.tsx`, `app/[locale]/[[...path]]/page.tsx`.
- `app/api/health/route.ts`, `app/api/data/route.ts`, `app/api/signals/[slug]/route.ts`, `app/mcp/route.ts`.

Keep:
- `COMPLETED` verified only if it proves actual upstream requests, an existing persisted edition and completed check; failed/degraded/zero-call never freshens it.
- A successful data check with no new official observation updates **job evidence**, not original edition `committedAt` or events.
- Model score validity is a function of last verifiable complete check **AND independently eligible source observation ages**. No fake score resurrection.
- Last attempted job distinct from last complete verification distinct from last changed economic edition distinct from last recorded event.
- A D1 timeout is `UNAVAILABLE`, not "no records".
- The dashboard must not announce "next automatic run" if no schedule exists.

Require real private D1 readback of `job_runs`, `provider_checks`, `editions`, `latest_pointer`; preserve immutable snapshots and source revision history. If working scheduler permission remains blocked, show `AUTOMATION_NOT_ACTIVE` truthfully.

## 2. P1 — add educational Bitcoin Protocol Lab by PORTING MODULES

Proven candidate pieces:
- `lib/bitcoin/protocol-lab.ts` — safe deterministic subsidy/fee calculations; zero network.
- `app/api/bitcoin/protocol-lab/route.ts` — 400 malformed, 405 writes, no provider, no D1.
- `components/bitcoin-protocol-lab.tsx` — responsive bilingual React component; no API, secrets, storage, useEffect or polling.
- `styles/brangecycle.css` — transplant **ONLY styles scoped under `.bc-lab`**, do NOT overwrite the Site's new global/theme CSS.
- `components/pages.tsx` — old-GitHub integration example mounts `<BitcoinProtocolLab locale={l}/>` inside the Bitcoin route. The Site's Bitcoin page may be structured completely differently; insert the component manually rather than replace the page.

Product requirements:
- Default block 840,000 is explicitly **historical example**, never displayed as current tip.
- BTC issuance includes unspendable genesis subsidy; do not call it circulating spendable supply.
- Fee estimates depend on user-entered vbytes and sat/vB; no claims of actual fee market recommendation or confirmation guarantees.
- Keep user inputs on the device (React state) only; never collect wallet addresses/xpubs/node URLs/credentials.
- Accessible focus/labels, aria-live output, user-friendly invalid input, small visible disclosures.
- Keep muted orange, white space, same light/dark palette and 160ms theme; avoid pop-up overlay, heavy charts or new images.
- Preserve all original bitcoin/macro graphs and compare features; tool is incremental.

## 3. P2 — prepare Bitcoin reference feeds WITHOUT turning them on

- `lib/bitcoin/reference-quotes.ts` is a pure offline parser for documented CoinGecko Demo `simple/price` BTC/USD and EUR responses, with timestamp-based freshness, null fields, attribution and hard-fail unapproved sponsor/archive/raw redisplay rights.
- Do **not** add any CoinGecko fetch, API key, public JSON proxy, cron, cache of provider raw history or Demo-based sponsor-funded display now.
- Treat CoinGecko as optional aggregated reference, not node-consensus evidence or a guaranteed execution price.
- Consult `docs/COINGECKO_FREE_COMMERCIAL_REVIEW.md` and `docs/CLARK_MOODY_CLEAN_ROOM_RIGHTS_AUDIT.md` before any live integration.
- mempool.space and Esplora are separate possible sources for blocks/fees. The pure `normalizeMempoolRead` validator in `lib/bitcoin/protocol-lab.ts` does not fetch either. No new live provider is enabled by porting it.
- Keep separate clocks/retention for BTC live, Bitcoin network, macro series and editorial events. NEVER cause a new macro edition for a BTC quote-only refresh.

## 4. Automation / scheduling is NOT equivalent to a personal reminder

- BrangeCycle must autonomously run a protected, authenticated ingestion job if/when the hosting platform supports a private scheduled writer with secure scoped identity.
- A ChatGPT personal automation can only *monitor and report* by default; it is not a reliable substitute for the D1 writer.
- GitHub Actions' repo token cannot magically authenticate to a private Sites installation. Do not store browser cookies, account sessions or OAuth credentials in GitHub.
- Do not create public unauthenticated `/api/jobs/check` POST routes or bypass Sites access controls.
- NO claim of scheduled updates until a real run produces documented provider fetch attempts and writes a D1 job record visible on `/es/estado-datos`.
- Preserve owner's existing five ChatGPT tasks and their existing functions.

## 5. Rights & ethics

- Clark Moody's observed categories can inspire independent functionality. No reuse of its JS/assets, undocumented internal API, copyrighted display arrangement or feed accounts.
- CoinGecko Demo: free API does not guarantee sponsored commercial display; client, sponsor and raw data redistribution rights are not equivalent. Written clarification required before dependent public release.
- FRED distributed-data rights and CoinGecko raw caches require source-by-source review before future commercial sponsorship.
- Sponsor model preference: ONE discreet clearly labeled Bitcoin-only sponsor when lawful. No sponsor editorial control, no tracking pixel, no paywall, no trading signal.
- Respect nonsectarian Austrian/cypherpunk charter in `docs/BITCOIN_FIRST_EDITORIAL_CHARTER.md`: Back, Finney, Chaum, Menger, Mises, Hayek and Ammous as ideas to analyze rather than appeals to authority.
- No advice to buy/sell or promises that Bitcoin price, issuance or macro regime implies returns.

## 6. QA gates, in order

### Before porting
- GitHub candidate: `npm run check:independence`, `npm run check:handoff`, `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`.
- Confirm P0 schema and React component contracts against the actual most recent Sites source. GitHub CI success **does not** certify the Site.
- Validate candidate at least: historical 840,000 -> 3.125 BTC; 141vB*2.5sat/vB -> 353 sats; invalid heights/rates; no API calls from UI.

### After porting into private Site
- Run the most recent Site test suite; preserve at least all previous 78 tests/16 hosted checks if comparable, but describe actual numbers only.
- Inspect bilingual UI on light/dark desktop and narrow mobile, including input spacing/labels, keyboard navigation, browser theme toggle, reduced motion, Gondor and hero artwork. If supported Sites browser controller is unavailable, mark UI browser QA **BLOCKED**, not "passed"; do not improvise unsupported browser automation.
- Check all existing v1.1 124 conditional interpretations, model/economic provenance, data integrity and CSV chart consistency.
- Verify private `GET /api/bitcoin/protocol-lab?height=840000&vbytes=141&sat_per_vb=2.5` returns valid historical/educational JSON and `POST` returns 405. No upstream requests, no new D1 rows.
- Verify `/es/estado-datos` and `/en/data-status` separate old successful checks, recent failures, unchanged observations and D1 outage. Do not run false-economics live injections.
- Any actual source ingestion requires owner-authorized credentials/scoped service and true D1 readback with IDs, timestamps and provider request counts.
- Check responsiveness, actual network cost, readable error states and absence of new trackers/sponsor placeholders.

## 7. Rollback and reporting

- Preserve a newer private Site backup/export before edits; no destructive migration.
- Record original revision, target revision, changed files/features, test commands and outcome, unresolved permissions.
- If a P0 data integrity test fails: revert new integration to saved private Site source; do not blindly reset D1 history.
- If only lab UI causes problems: remove `<BitcoinProtocolLab/>` from the Bitcoin route; backend math remains self-contained, and no D1 changes were made.
- If provider licensing is unknown: leave network adapter unused, **not** "partially live."
- Do not commit/push to `main`, modify ABCM, make private Site public or activate new paid provider.
- Produce a brief **Spanish** final report: exactly what is deployed private, whether autonomous ingestion actually works, what passed, what remains blocked and whether new work can be safely merged.

## 8. Decision register

| Question | Answer as of 2026-10-15 |
|---|---|
| Is GitHub the latest Site source? | **NO / NOT PROVEN**; Site has v1.1 and subsequent UI work |
| Can the independent math be ported without ABCM network? | **YES**; original local implementation |
| Can CoinGecko immediately power an ad/sponsor-funded Site for free? | **NOT CLEARED**; do not enable |
| Does this handoff automate macro ingestion? | **NO**, scheduling remains a separate blocker |
| Does passing Node CI equal hosted Site pass? | **NO** |
| Are any GitHub PRs authorized to merge to main? | **NO** |
| Is ABCM modified? | **NO**, historical read-only reference |

**Success condition:** Sites adopts only the compatible audited features atop its newest private source, the user sees a fast explainable Bitcoin Lab and truthful data health, no existing feature is lost, and no new costs or public permissions are introduced.

## SECURITY PATCH APPENDIX — October 2026 (separate unmerged GitHub candidate)

The GitHub release now includes the reviewed `audit/security-deps-20261015` changes (merged PR #5), including an upgrade to `pnpm@11.28.5`, current Node-24-based SHA-pinned GitHub Actions, strict package audit and tested Sites bootstrap-version guards. **The actual private Sites runtime may still provide only the older pnpm 11.25.0 image binary.** Do not transplant `packageManager` or the new installer wholesale into that Site until Work verifies that its image or supported owner-owned Corepack path can supply the new version.

Security audit details: `docs/SECURITY_DEPENDENCIES_20261015.md`. There is one **unpatched HIGH** GHSA-vfj7-8cjw-p6xm in build/lint `braces`. It remains explicitly disclosed and is never asserted to be repaired. CI runs an uncompromised production audit plus a full audit permitting ONLY this dev/build-time exception; other advisories fail.

The GitHub release-branch handoff instructions and private Site source must be reconciled first; the patch does **not** authorize deploying or changing the managed Sites image.

