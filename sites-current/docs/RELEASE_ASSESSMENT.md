Final Phase IV note: a source-age regression was found and corrected before final packaging. 98 tests now include recent checks over independently expired source observations. End-to-end private HTTP performance remains outside 400ms: 12 successful reads at concurrency 1/5 measured whole-request p95 0.26–6.41s; header-stage app timing is separately recorded. No browser/CWV pass is claimed.

# Phase IV operational candidate — 15 October 2026

See DATA_OPERATIONS_RUNBOOK.md, DATA_STATUS_EXPLAINED.md and TWO_DAY_SILENCE_ROOT_CAUSE.md. 98 automated tests pass, typecheck passes, lint has zero errors and two unchanged vendor warnings. Private runtime v19 deployed: 9 operational HTTP checks plus all 16 visual-baseline HTTP checks PASS. A real manual intake made 15 requests, validated 20 series and saved edition bc-851cad5feec29d62328b28ab; native D1 readback confirms 3 jobs, 2 editions and 17 events. Autonomous ingestion is not proven. Autonomous scheduling is BLOCKED_PENDING_HOST_TRIGGER; weekly QA supervises only. Earlier counts below are historical.

# Current visual candidate — 2026-10-15

Visual system 1.2 is ready for owner-private review: 78 automated tests and typecheck passed; 168 asset variants decoded and 24 text contrast pairs calculated (minimum 4.89:1). Build passed. Hosted HTTP verification passed 16 checks, including nine page routes, 64 exact resource hashes/MIME types, private access, database health and unchanged read-only data behavior. See evidence/hosted-visual-system.json. Browser QA remains BLOCKED, so this is not visual, accessibility or Core Web Vitals certification. Existing public-release, scheduler and performance blockers are unchanged. See VISUAL_SYSTEM_REVIEW.md and THEME_TRANSITION_NOTES.md.

The following assessment is historical; its counts and worker hashes do not describe the new visual source.

# BrangeCycle · private release assessment

**GO for owner-private review; NO-GO for public launch.** Updated 14 October 2026 after the branded imagery, filtered change archive, shared read view and hosted regression fixes. GitHub is also private at the owner’s request.

The completed GitHub handoff is [draft PR #1](https://github.com/JimBLogic/brangecycle/pull/1), with 255 initial files verified by blob hashes and modes. The implementation is on a release branch; main has not been merged. No owner credentials were needed.

| Gate | State | Executed evidence / remaining limit |
|---|---|---|
| G0 capabilities | PASS with browser limit | Independent Sites project, own D1 and private deployment. Required browser controller absent. |
| G1 source diligence | PASS | ABCM master checked before and after: `30476a06626f7b55cde7163d774ce6d25d42a988`. No ABCM writes; MIT notice and exact calculation parity preserved. |
| G2 durable economics | PASS for private candidate | Own durable edition with 20 populated series, 12/14 model inputs and 85% original weight; PROVISIONAL. Schema, fencing, recovery and actual export restored into isolated SQLite. |
| G3 unattended checks | BLOCKED | Protected on-demand jobs work. Daily recovery correctly skipped a healthy check younger than 24 hours. Native schedule remains disabled because of the five-task account limit. No unattended or hourly-monitor claim. |
| G4 experience | IMPLEMENTED; browser QA BLOCKED | Bilingual routes, charts/tables, comparison, Radar and themes; new original imagery and vector identity. Fourteen ES/EN routes verified by HTTP SSR. Interactions and physical devices remain unverified. |
| G5 intelligence/content | PARTIAL | Current-edition headlines, bounded type/series/date history filters, stable snapshot links, local Radar and 12 modules/48 questions. Reviewed briefing publication, article revisions and full external-link review remain incomplete. |
| G6 quality | PARTIAL | 55 backend/render/theme tests, strict typecheck, lint with two unchanged reference warnings, build, 28 hosted HTTP checks and 26 hosted visual-resource hash/MIME checks pass. Browser/a11y/CWV, full hosted restore and sustained monitoring remain blocked or untested. |
| G7 release | PASS for private checkpoint | Owner-only Site; private GitHub release branch and draft review. Public publication is not authorized. |

## Actual results

- `evidence/tests-logo-v3.tap`: 55 PASS, 0 FAIL, including seven theme regressions; prior 48-test evidence remains in `evidence/tests-v7.tap`. Includes economic golden parity, temporal integrity, revisions, provider failures, query validation, bounded streamed job input, compressed weak ETags, storage isolation, commit invalidation and 100 reads sharing three SQL queries without writes.
- Prior candidate `evidence/v7/hosted-smoke.json`: 28 PASS, 0 FAIL. This record predates the brand/theme v3 correction. HTTP checks cover SSR, private rejection, real stored API data, read-only load, protected job validation, weak-ETag 304, change filters, independent Bitcoin check, backup and asset bytes. They do not execute a browser interaction matrix.
- `evidence/brand-assets.json`: 35 file integrity/type/dimension/budget checks PASS. Eighteen AVIF/JPEG derivatives plus eight identity/card files are served by the Site; nine WebP variants are retained for download. Every served visual resource matches its file hash and native MIME. AVIF mobile files are 5.4–8.0 KB; JPEG mobile fallback files are 10.2–13.0 KB.
- Runtime dependency audit: zero findings. Complete build/dev audit: one high `braces` advisory, without an upstream patch. Two esbuild advisories were corrected using the pinned 0.28.1 override; migration tooling and the Site build still pass. No global security certificate is claimed.
- Original 24 dark/light color-token contrast pairs remain recorded; the light SVG wordmark now uses the Site’s accessible dark orange, with measured contrast 5.34:1. These are calculations, not rendered WCAG certification.
- Actual private D1 export restores into isolated SQLite with nine tables and matching content hash. No hosted restore drill has been performed.
- Native publication screenshot at 1200×750 confirms the dark Spanish header, artwork and dated status strip. It is not mobile, Firefox, keyboard, zoom or assistive-technology proof.

## Observed hosted failures and corrections

The first new hosted pass (`evidence/v5`) recorded 26 PASS / 2 FAIL: gzip weakened an ETag while the server compared only strong tags, and WebP was served as `application/octet-stream`. Weak comparison now returns 304 correctly. A standard Cloudflare `_headers` override did not correct WebP MIME in this Sites path (`evidence/v6`: 27 PASS / 1 FAIL), so the production image fallback was changed to JPEG. AVIF remains the preferred lightweight format; WebP is preserved outside public assets for reuse. The subsequent `evidence/v7` pass verifies every served file. Earlier failing records are retained.

## Performance remains unresolved

The final 100-request private HTTP pass measured p50 6625 ms and p95 7608 ms: the <400 ms end-to-end target FAILS. A separate controlled profile of the shared read view measured application header-stage p95 239 ms and whole-request p95 6330 ms; the empty robots route reached p95 8080 ms. This supports the inference that much of the measured delay lies outside the app handler, but the private dispatcher/network cause has not been isolated. Read-view timing includes its checks and is not a pure D1-query benchmark. No field Core Web Vitals or interaction latency is claimed.

## Public-launch blockers

1. Required desktop/mobile browser matrix, hydration/console/CSP checks, focus/keyboard, zoom and assistive-technology review.
2. Scheduling capacity, a real unattended invocation/readback, independent monitoring and alert delivery.
3. End-to-end read latency target and field/per-device performance evidence.
4. Build-tool high advisory disposition, full hosting/privacy/brand review, and commercial dataset rights. SPX/VIX/Baa CSV remains disabled.
5. Reviewed briefing publication, immutable article/correction workflow and educational external-link checks.
6. Hosted restoration and sustained operational evidence.

## Browser verification rule

The [Sites SKILL.md](sandbox:/root/.codex/plugins/cache/openai-curated-remote/sites/1.0.2-remix-a.1/skills/sites/SKILL.md) explicitly requires: “If `$control-browser` is unavailable, skip browser QA: do not start a preview server, install a browser, or improvise another browser-control path.” That controller is absent here. HTTP SSR and a native screenshot cannot substitute for browser validation.

Code and data remain independent of ABCM. Observation dates are preserved; a recent venue quote does not refresh the macro edition or imply a live ticker. The experimental score is not a recession probability or expected return.

## Brand/theme v3 correction

The coin now supplies the initial B, joins directly to the live HTML rangeCycle wordmark, and exposes BrangeCycle as the accessible name. Its thick orange ring, dark center and white glyph work on both backgrounds. The v3 logo, favicon and social-card URLs avoid reusing old cached asset names. The light orange passes 4.5:1 on all three solid light surfaces (minimum 4.61:1). Browser/system preference, saved choice, blocked storage, live system changes and cross-tab changes are verified by seven unit regressions. Stronger light image opacity and a fade behind the text replace the pale image treatment. The new source-token checks pass 40/40; they do not certify rendered contrast. The required browser controller is still absent. Current hosted focus checks are recorded separately after owner-private deployment.

`evidence/hosted-brand-theme-v3.json`: 8/8 focused hosted checks PASS. Both locales serve the joined, accessible wordmark and pre-paint theme script. The actual CSS has the system-preference fallback and compact spacing; all eight v3 identity resources match hashes and native MIME. Private rejection, stored-data 304 and unchanged macro job/edition state pass. The source `b3061d4f9451c0544bb0782cc62f986b7272d18c` was deployed owner-private for this readback; the subsequent checkpoint records evidence without changing the validated application build. This is HTTP verification, not browser execution.
