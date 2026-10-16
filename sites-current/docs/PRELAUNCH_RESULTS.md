# BrangeCycle prelaunch (private) — Verified GitHub-only QA

**Report prepared 2026-10-16. Deployment decision: NO-GO for public launch or Sites integration.**
This records the **actual results**, not a proposal. All application/browser assertions below concern an **isolated local production-worker build with fresh empty D1**, not the private hosted Site v22.

## Provenance

- GitHub DRAFT PR: [#10](https://github.com/JimBLogic/brangecycle/pull/10), stacked on [PR #6](https://github.com/JimBLogic/brangecycle/pull/6). [PR #9](https://github.com/JimBLogic/brangecycle/pull/9) v23 integration kit remains separate and untouched.
- **Exact tested asset-inclusive source:** `46d6b0472a5fd1ede2f2430652b31d0ab027c3c4`. Workflow exporter recorded this SHA, and the validation job checked out the same SHA.
- **Passing hosted GitHub Actions run:** [#38885032353](https://github.com/JimBLogic/brangecycle/actions/runs/38885032353), with `assets` and `validate` jobs both completed `success`.
- Earlier failed run [#38883811130](https://github.com/JimBLogic/brangecycle/actions/runs/38883811130) is retained: its Node assertion expected incorrect privacy wording. Later revisions fixed that and canonical routing, followed by a fresh **full** passing run.
- Private evidence artifact: `private-prelaunch-46d6b0472a5fd1ede2f2430652b31d0ab027c3c4`, ID **12038733449**, 4,190,991 bytes, GitHub 7-day retention. Includes logs, private screenshots and browser report.
- No application source change was made by writing this report after the tested commit. **Do not conflate the later documentation-only branch SHA with the exact tested source SHA.**

## Verified checks from actual runner logs

| Check | Final result |
|---|---|
| Node 24, pnpm 11.25.0 and frozen install | PASS |
| Typecheck | PASS |
| Lint | PASS: **0 errors, 2 inherited warnings** (unused symbols) |
| Node suite | **137 tests / 137 passed / 0 failed / 0 skipped** (corrected from interim report of 136) |
| Production build | PASS |
| Source/storage inventory | PASS: **71** inspected source/build files |
| Encoded asset generation | PASS: 72 manifest records and generated derivative exports |
| Browser matrix | **48/48 PASS**, Chromium/Firefox/WebKit × 375/768/1280/1440 CSS px × ES/EN × dark/light |
| Theme selection and persistence | PASS |
| Privacy localStorage controls (scoped deletion) | PASS |
| Screenshots | **16** actual local screenshots |
| HTTP/no-JS/private SEO | **17** recorded HTTP checks, including noindex/private robots/empty sitemap and correct ES/EN 308 trailing-slash redirects |
| axe accessibility | **4** page/theme checks, **0 automatic violations**, with `color-contrast` incomplete requiring manual inspection |

Source audit counts: `localStorage: 7`, `sessionStorage: 0`, `cookie: 1` (development auth source), `network: 6`, `externalFont: 0`, `tracking: 0`, `embed: 0`. These are **static source hits**, not a comprehensive live hosting cookie inventory.

One actual local HTTP response for a WebP returned `image/webp`, but this **does not clear the hosted Sites delivery MIME issue**. Existing AVIF/JPEG fallbacks remain selected. No real app cookie banner was added because no nonessential tracking was identified in the scoped candidate source/network checks; **hosted auth cookies, logs and any legal duties remain unverified**.

Local lab browser LCP values across the recorded samples ranged **180–352 ms**, CLS reported **0**. These measurements were from an **unthrottled GitHub runner**, not mobile devices or real-user Core Web Vitals. **INP was not measured.** Do not extrapolate launch performance or field p75.

## Visual deliverables and policy

- Existing original mountain/planet/citadel artwork retained; no competing replacement illustrations generated.
- **18** new responsive WebP derivatives (three existing families × two themes × 480/960/1440 widths), prepared but not selected live pending hosted MIME verification.
- **4** ES/EN × dark/light social PNGs at 1200×630 with editable SVG layout sources; favicon SVG, ICO/PNG sizes.
- Manifest with dimensions, bytes, origin and hashes: `assets/prelaunch/manifest.json`. Derivatives preserve the existing source artwork and do not assert exclusive rights.
- Private SEO mode is **hardcoded/fail-closed**: noindex, disallow-all robots, empty sitemap, no public JSON-LD or crawler mode activated. Hypothetical public behavior is gated in code and tests but is **not an authorization to publish**.
- Radar stores preferences locally and **sends the selected reference edition ID to the changes API** during comparisons. Privacy text now describes that nuance.

## Still blocked / cannot be claimed

1. **Actual Sites v22 source parity** and v23 selective port/integration are unverified. The GitHub candidate is not the hosted v22 or a validated v23.
2. **Actual hosted version rollback AND current D1 export/isolated restore** are untested. Application archive != database backup; no migrations or Site deployment were performed.
3. Hosted WebP MIME, cookies, authentication logs and other platform-side collection require an authorized environment readback.
4. Authorize `/api/jobs/check` and write-capable `/mcp` independently of public read access **before any expansion of Site audience**. Robots, optional Origin and a feature flag are not authentication.
5. Real same-edition economics and CSV/graph fidelity on hosted D1 not tested by this local empty-D1 QA.
6. Manual contrast review, realistic throttled/accessibility/performance checks, formal legal identity/privacy/data rights review and an actual autonomous ingestor remain open.
7. No Google/Search Console indexing, external crawler tests, public release or production SEO claims were made.

**Controls preserved:** repository private, PRs #6/#8/#9/#10 DRAFT, Sites v22 untouched, no PR merge, no production D1 mutation, no personal task automation modification and no public indexing/crawling. Existing Actions USD 0 hard stop was explicitly confirmed by the owner prior to use.

## Next gated handoff

Keep PR #10 DRAFT as a reviewable prelaunch **GitHub-only** candidate. To integrate, first establish an isolated, recoverable Sites/D1 working environment, selectively port compatible changes onto the **actual** v22 source, test real data and access control, then save a new **private** version only if evidence supports it. Do not deploy GitHub candidate over v22 wholesale.

References: run #38885032353 and its short-lived private artifact; GitHub PR #10 files, Issue #7, `PRELAUNCH_GITHUB_ONLY.md` and `RECOVERY_CAPABILITIES.md`.
