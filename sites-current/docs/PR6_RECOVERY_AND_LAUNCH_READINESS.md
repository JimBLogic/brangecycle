# PR #6 recovery and launch readiness — 16 October 2026

**Decision: NOT READY. Keep PR #6 DRAFT. Do not merge, deploy or enable public crawling. Phase 2 has not started.**

PR #6, its 27 changed-file patches and all review/comment collections were read. Issue #7 and all its comments were read. The comment/review collections were empty. This report records a limited recovery of the existing draft; it does not certify the interrupted candidate or implement Issue #7 ahead of its dependency.

## Provenance and audience

| Item | Verified state |
| --- | --- |
| Repository | JimBLogic/brangecycle is private |
| PR #6 | Open, DRAFT; refine/premium-ui-integrity-20261016 against release/brangecycle-0.1.0-rc.6 |
| Recovery parent | 08c8f15d306c8a0f7749d09390e792b2088d2d88 |
| Release parent | 4b6acca4a4aa2183672ad05405be9664bd63c2f1 |
| Private Sites version | v22; source 78a7224fc921dd2e04fa5a97c210b3236f500338 |
| Sites access readback | custom owner-only audience: one allowed user, zero groups, zero external visitors |
| Full v22 source reconciliation | BLOCKED; provenance is known, checkout/byte parity is not certified |
| Deployment or merge in this recovery | None |
| Phase 2 branch or PR | None; requires baseline validation first |

The root application and the sites-current mirror are distinct source candidates. SOURCE_SYNC_MANIFEST.json is historical v21 evidence. It must not be used to claim this draft is the deployed v22 source.

## VERIFIED

Three failures were reproduced against the recovery parent using isolated helper execution:

1. A one-year view ending on 2024-02-29 excluded 2023-02-28 because Date.setUTCFullYear rolled the anniversary to March 1.
2. A Q1 annual comparison missed a source observation dated 2025-03-31 when the latest Q1 observation was dated 2026-01-01.
3. The same leap-day selection error removed an observation from the raw view CSV.

The candidate passes **8 isolated logic cases**: 1/5/10-year leap-day cutoffs, ordinary anniversary/input preservation, calendar-quarter annual alignment, no adjacent-period borrowing, constant mini-scale behavior in ES/EN, finite varying/empty scales, selected raw view/CSV equality, and normalized quarterly view/CSV provenance equality.

These cases executed in orchestration V8 after explicit removal of type-only syntax from three pure helper modules. The unmodified test bodies used in-memory test/assertion stand-ins. The adapter and Git blob IDs are recorded in evidence/pr6-isolated-probe-adapter.mjs and evidence/pr6-recovery-20261016.json. They did **not** execute Node, TypeScript checking, React rendering, application routes, D1 or a browser. CSV checks compare the shared view model with the CSV; they do not establish what pixels or downloaded files a browser produces.

Nine additional stand-in probes executed the unchanged theme bootstrap and setter: default dark under either system preference, saved light/dark, invalid/denied storage, and explicit light/dark selection including denied persistence. These establish the JavaScript branch behavior only. Before-paint behavior, reload/navigation, storage events and the actual buttons still require browser QA.

Git tree comparison against the recovery parent confirms all 324 root files, 7 canonical economics files, 13 vendor files, 3 database source files and 255 public asset files retain their blob hashes. The workflow guard and private indexing boundary are unchanged. This is source preservation, not an audit of live database contents or a successful economic test suite.

The unchanged source boundary includes app/layout.tsx, the localized page metadata, app/robots.ts and app/sitemap.xml/route.ts. The existing sitemap route returns an empty URL set with no-store; the absence of sitemap.ts does not mean no sitemap route exists. Robots exclusion is a crawler instruction, not authentication. Sites access control remains the private access boundary.

## IMPLEMENTED BUT UNTESTED

- Leap-day chart ranges now clamp the anniversary to February 28 in non-leap target years.
- Annual quarterly readings now match the same calendar quarter in the previous year while retaining actual source dates. Monthly matching and canonical economic formulas are unchanged.
- Constant mini charts now use a nondegenerate fitted scale. Varying series retain their observed endpoint labels.
- Eight pure regression cases and one React SSR regression case were added. Eight were exercised through the limited adapter; **zero of these nine were run under Node**, and the React case has not executed.
- The earlier shared chart/table/inspector/CSV implementation, responsive axes, API validation, scheduler test-clock correction and appendChild correction still await complete candidate validation.

The mini-chart component integration, framework imports, typings, lint compatibility, SSR output and browser layout are unconfirmed. The helper results must not be promoted into an application pass.

## BLOCKED

The selected execution environment is offline (409 environment_offline). No terminal, Node/package-manager runner or supported browser controller is exposed. Consequently the complete candidate typecheck, lint, tests, economic integrity suite, production build, exact hosted-source comparison and visual matrix cannot be completed in this session.

The only Actions workflow explicitly prohibits dispatch and its marker until the account's $0 hard billing stop is independently verified. That verification is unavailable. The guard was neither edited nor bypassed; no alternate workflow, marker or dispatch was created.

Historical evidence remains historical: the fresh pre-refinement baseline was 97/98 tests with one expired scheduler-attestation assertion, and lint had zero errors/two inherited vendor warnings. Twelve private HTTP reads reproduced multi-second end-to-end latency without errors; sample sizes were small. The earlier 36 source-token contrast calculations are not rendered accessibility results. None of these records validates the current head. There is no new after-performance measurement, security scan, crawler runtime test, Core Web Vitals result or before/after screenshot pair.

Existing publication screenshots are not screenshots of this candidate. No new screenshots were captured.

## Phase 1 acceptance checklist

| Acceptance criterion | Status | Evidence or remaining gate |
| --- | --- | --- |
| Read PR #6, diff, reviews and Issue #7 completely | VERIFIED | Native GitHub reads; empty comment/review collections |
| Repository and Site remain private | VERIFIED | Repository metadata and Sites audience readback |
| Preserve noindex/disallow/empty-sitemap source | VERIFIED | Unchanged source blob IDs; runtime headers remain pending |
| Preserve root, weights, canonical model, assets and guard | VERIFIED | Recovery Git tree hash comparison |
| Fix leap-day, quarter alignment and constant scale defects | IMPLEMENTED BUT UNTESTED | Pure helper checks pass; integration/full runner pending |
| Node regression tests including constant-series SSR | BLOCKED | Restore executable environment; retain TAP/log output |
| Complete economic integrity, tamper, withholding and historical-edition tests | BLOCKED | Existing local-fixture suites; do not use production D1 as a fixture |
| Chart/table/CSV and pinned API edition consistency | BLOCKED | Pure view/CSV checks pass; Node API/SSR/browser checks pending |
| Typecheck | BLOCKED | No final successful candidate result |
| Lint | BLOCKED | No final successful candidate result |
| Complete test suite | BLOCKED | No final successful candidate result |
| Production build | BLOCKED | Not run on this recovery candidate |
| Reconcile full v22 source and intentional diff | BLOCKED | Obtain exact checkout, preserve root and any newer Sites work |
| Desktop/mobile × ES/EN × dark/light | BLOCKED | BROWSER_QA_PREMIUM.md, 16 viewport/language/theme cells |
| Dark first paint; explicit light persists; keyboard/touch and reduced motion | BLOCKED | JavaScript stand-ins do not verify actual browser behavior |
| Console/network, focus, zoom, screen-reader names and rendered contrast | BLOCKED | Supported browser and actual candidate required |
| Before/after screenshots | BLOCKED | Record source SHA, route, viewport, locale and theme for each |
| Comparable performance and bundle measurements | BLOCKED | Same environment, sample method and authenticated path; no improvement claim yet |
| Mark baseline validated and begin Issue #7 | BLOCKED | All applicable gates above must close first |

## Recovery procedure

Use a restored executable checkout at the exact draft head. Preserve existing toolchain/lockfile inputs and the independent root release candidate. The mirrored Site declares pnpm 11.25.0; the root has its own toolchain. Do not change either to bypass a failed check.

The following commands are **instructions, not executed results**. Run from sites-current after dependencies are available through the approved installation workflow, record the exact head and exit codes, then fix genuine failures:

```sh
pnpm run typecheck
pnpm run lint
pnpm run test
pnpm run build
```

A focused diagnosis may use the existing loader before the full suite:

```sh
node --import ./tests/loader.mjs --test --test-reporter=tap tests/chart-boundaries.test.mjs tests/chart-view.test.mjs tests/chart-interpretation.test.mjs tests/snapshot-chart-api.test.mjs tests/economics.test.mjs tests/operations.test.mjs tests/theme.test.mjs
```

These suites must import the real modules; the isolated adapter is not the acceptance runner. Cover immutable edition tampering, failed/incomplete source verification, freshness/edition-age separation, missing-weight renormalization, exact raw/normalized values, original source dates, rights restrictions, strict queries and no mutation of stored snapshots. Use synthetic/local fixtures for failures; do not trigger ingestion, live provider calls or migrations on production.

Reconcile the exact deployed v22 checkout against sites-current and document every intended difference. Refresh Sites provenance before any later handoff. Run the supported browser procedure on the built candidate and collect actual evidence. No GitHub commit schedules a Sites deployment. This task leaves the draft unmerged and undeployed.

## Phase 2 acceptance checklist — not started

Every row below is **BLOCKED on Phase 1**. This is a dependency checklist, not an implementation claim.

| Area | Required acceptance evidence |
| --- | --- |
| Separate scope | New branch and DRAFT PR for Issue #7 after baseline validation; no changes to billing guard or automations |
| Original visual assets | A small curated set of original hero/editorial compositions, master sources, adaptive dark/light variants and documented ownership/method |
| Responsive assets | Needed 480/960/1600/2400 variants, optimized AVIF/WebP/fallbacks, dimensions/bytes/checksums and correct responsive loading |
| Brand composition | Retain mountain, planet/citadels and small Gondor/About placement; readability, minimal clutter and reduced motion verified |
| Social previews | Original 1200×630 previews and truthful ES/EN metadata; no fictional owner or data/license claims |
| Crawl boundary | Fail-closed private/public policy; preserve private/noindex until explicit approval; never treat robots as auth |
| Technical SEO | Truthful canonicals, reciprocal hreflang/lang, curated future public sitemap, genuine lastmod, parameter/404 behavior and accessible SSR |
| Structured data | Only factual entities/datasets/ownership/licenses supported by evidence; human details must be supplied/confirmed |
| AI discovery | Draft search-indexing policy separately from model-training policy; no user-agent authentication bypass |
| Storage/privacy | Actual cookie, browser storage, request, analytics and log inventory; meaningful controls and consent only where needed |
| Legal content | Honest bilingual placeholders pending real operator/contact/jurisdiction/license information and human review |
| Validation | Build/tests plus measured performance, accessibility, security, network/crawler readability and before/after visual evidence |

## REQUIRES HUMAN APPROVAL

Public audience access and public crawling/indexing remain prohibited without the user's explicit approval. Search discovery and model-training permissions require distinct policy decisions; no permissive crawler policy is activated here.

Real legal operator/contact details, dataset redistribution licenses and any rights statements must be provided or confirmed rather than invented. Legal text requires the appropriate human review before a public launch. A future merge or release is a separate decision after validation; this report does not authorize it.

The current draft can be reviewed as source. The complete platform, the original Phase 2 asset package and launch readiness remain blocked by the baseline dependency.
