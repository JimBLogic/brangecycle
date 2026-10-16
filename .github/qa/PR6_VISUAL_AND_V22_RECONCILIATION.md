# BrangeCycle PR6 — browser QA and hosted v22 reconciliation (2026-10-16)

## Decision
**LOCAL-PRODUCTION BROWSER QA PASS; HOSTED v22 SOURCE PARITY UNVERIFIED. DO NOT MERGE OR DEPLOY.**

Exact PR6 app source: `d819adecb8a40f8637a9e9ecb5faaf95d423c9ed`. GitHub repo and Sites remain private, Sites v22 remains deployed. The independent CI branch's extra files are strictly GitHub QA infrastructure and did not modify `sites-current/`. No hosted ingestion or D1 mutations were performed.

## Step 1 — Playwright (completed)

- [First actual run #38875579296](https://github.com/JimBLogic/brangecycle/actions/runs/38875579296): **FAIL 28/48**, 12 screenshots. Ran Vite development preview and reported HMR/CSP module issues, a hydration warning, and a theme interaction timing failure. This result is retained, not hidden.
- [Second actual run #38876331963](https://github.com/JimBLogic/brangecycle/actions/runs/38876331963): **PASS 48/48, 0 reported failures**, 12 screenshots, and theme-toggle/persistence test PASS. Used the same immutable PR6 source, compiled with `pnpm run build`, served via local Wrangler worker on `127.0.0.1:8787`, Node 24, pnpm 11.25.0 and Playwright 1.56.1.
- Matrix: **Chromium, Firefox, WebKit × [375,768,1280,1440] CSS px × ES/EN × dark/light**. Each case visited Home, Signals and Data Status. At 1280px, additional Cycle, Bitcoin/Academy/other route surfaces were checked according to the script. Assertions covered status 200, main/h1, HTML language, theme, noindex, no horizontal overflow, image loading, JavaScript/page console errors. Separate Chromium theme toggle/persistence probe passed.
- Successful run artifact: `pr6-private-local-browser-qa`, artifact ID **12035542344**, 13 files (12 screenshots + report JSON), private and short-retention.
- Existing [source/Node CI run #38874560919](https://github.com/JimBLogic/brangecycle/actions/runs/38874560919): frozen install/typecheck/lint (0 errors, 2 inherited warnings), 118/118 tests and build all PASS.

**Scope limitation:** Empty local D1 and public-less local preview are NOT production economic observations. This does NOT establish charts populated with real hosted observations, provider accuracy, screenshot parity to v22, mobile physical devices, production browser access/auth, full rendered WCAG, or actual web vitals. All screenshots are **candidate production build rendered locally**, not actual Sites v22. The original dev-server warnings remain reproducible findings, but the compiled production worker passes this specific test matrix. Do not conflate dev-only failures with production defects.

## Step 2 — Read-only source reconciliation (partial; v22 blocked)

Known v22 hosted source identifier, as supplied by the earlier private Sites readback: `78a7224fc921dd2e04fa5a97c210b3236f500338`. It is a Site source identifier, NOT a GitHub commit accessible in `JimBLogic/brangecycle`: the GitHub commit lookup returned **422 No commit found**.

Current GitHub PR6 candidate is **3 commits ahead of** its release parent `4b6acca4a4aa2183672ad05405be9664bd63c2f1`, zero behind. Its changed files are scoped to `sites-current/` (application, chart/view, UI, tests, evidence and documentation). No root app replacement is part of PR6.

A **verified Git blob comparison against the stored v21 Sites mirror manifest only** (`sites-current/SOURCE_SYNC_MANIFEST.json`) found:

| Comparison against v21 Git mirror | Count |
|---|---:|
| Tracked files in old v21 manifest | 622 |
| Actual files in current `sites-current/` Git tree | 638 |
| Same path and Git blob SHA | 603 |
| Same path, changed SHA | 19 |
| New paths | 16 |
| Removed paths | 0 |

This v21 comparison confirms all 622 historic manifest paths still exist, but **does not prove v22 parity**. The historical manifest's own claims are restricted to the earlier Site version.

### Remaining required step (external authorized Sites export)
1. In an authorized Sites session, export or read the exact **currently hosted v22 source tree**, including file paths and content hashes. Establish its real version/provenance and private audience before comparing.
2. Perform path-normalized, byte-level comparison with `sites-current/` at the immutable PR6 SHA. Report identical, modified, added, missing and conflicting files. Preserve any newer hosted functionality rather than applying the older Git mirror wholesale.
3. Diff security-sensitive routes, role/access rules, theme defaults, user-selectable theme, workflows, integrity code, D1 schema/migrations and displayed sources first. Do not copy D1 contents, credentials or access tokens to GitHub.
4. Resolve verified conflicts as deliberate changes, then re-run Node CI and the compiled worker browser matrix on the final candidate SHA.
5. Only an authorized private Sites deployment, followed by actual hosted visual/read-only data verification, can clear the release parity/acceptance gate.

### Status
- CI compile/test: **VERIFIED PASS**
- 48-case isolated production worker browser matrix: **VERIFIED PASS**
- Historic Git mirror v21 source change inventory: **VERIFIED**
- Actual hosted v22 byte-for-byte comparison: **BLOCKED — needs authorized Sites source export**
- Hosted v22 auth, D1 data, live economic charts and browser comparison: **PENDING**
- Autonomous ingestion scheduling, production performance, legal/rights/public release: **NOT CERTIFIED**
- Merge, deploy, public indexing/crawling: **NOT AUTHORIZED; no action taken**

Source: linked GitHub Actions executions and immutable Git tree/blob evidence. All claims deliberately scoped.
