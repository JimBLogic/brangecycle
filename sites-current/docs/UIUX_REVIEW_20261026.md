# BrangeCycle UI/UX evolution — 26 October 2026

## Outcome and scope
Task-oriented navigation and a shorter overview built directly on hosted private v22 source `78a7224fc921dd2e04fa5a97c210b3236f500338`. No merger of experimental PRs #6/#9/#10; no edits to ABCM or CyberDailyLog; no D1 writes, migrations, provider, API, formula, model, authentication, schedule or indexing changes.

## Audit and decisions
CyberDailyLog hosted v30 and its current GitHub dashboard were inspected read-only. Useful principles: primary task first, explicit source context, compact operational summary, progressive disclosure and purposeful section art. Historical v28/v29 were not individually reconstructed; no claim of testing them.

The original BrangeCycle overview repeated destinations through featured signals, question cards, compact Radar and an editorial teaser. Model context appeared after the signals. Data health and methodology were primarily footer links. Its existing art, logo, palette and economic disclosures were already useful. Preserve those and improve the reading sequence, rather than create new pages or duplicate artwork.

## Implemented architecture
| Navigation | Existing destinations |
|---|---|
| Overview / Ahora | Current reading |
| Analysis / Análisis | Cycle and Bitcoin |
| Data / Datos | Series explorer |
| Radar & changes | My Radar and change archive / reviewed articles |
| Learn / Aprender | Existing academy |
| Transparency | Data health, methodology, sources, privacy, about, legal, changelog |

Desktop uses native disclosures, one open group at a time, Escape returning focus and outside-click dismissal. Tablet/small layouts have a grouped, scrollable native disclosure with all 14 destinations. Existing ES/EN URLs and locale-tail switching stay intact.

Overview: restrained mountain header → dated status → page anchors and first-visit guidance → cycle summary and coverage → verified changes → three featured signals → three editorial destination rows. The full Radar remains available on its existing page; the homepage no longer duplicates its form. No values, units, timestamps or formulas were rewritten. Full chart axis labels are now visible despite the legacy sparkline CSS rule.

## Assets and components
16 existing art families; `evidence/uiux-20261026/assets.json` inventories all 222 image files with sizes/hashes. No new bitmap generation was justified. Summit remains the hero. The existing signals/radar/verified pairs identify the three research destinations, lazy-loaded with fixed dimensions, hidden on narrow screens. Runtime art and logo bytes are unchanged.

New components: `ResearchNavigation`, `ReadingGuide`, `ResearchPaths`; refactored `Shell` and `Overview`. Existing theme policy remains dark by default with explicit persistent light choice. Existing reduced-motion handling remains.

## Verification
- **102/102 Node tests PASS**, TypeScript PASS, changed-component ESLint PASS with zero warnings.
- Baseline originally gave 96/98: two tests used wall-clock dates with October fixtures. Test-only reference clocks were fixed; an additional regression confirms old automation inspection becomes UNKNOWN. Runtime freshness/automation logic was not relaxed.
- 26/26 text-token contrast pairs pass 4.5:1. This is token math, not complete WCAG 2.2 AA certification.
- Real Chrome browser inspected all 28 ES/EN page routes: one h1, main landmark, noindex/nofollow and no horizontal overflow at desktop width.
- Native dropdown and Escape tested; desktop dark/light and explicit choice after reload observed. Light-responsive overview tested in real browser iframes at nominal 320/390/768/1024/1280 px (15px scrollbar reduces content width). No horizontal overflow observed. These are CSS viewports, not touch emulation or physical devices. Dark responsive matrix is NOT certified.
- Browser screenshots before/after, desktop light and selected narrow layouts are committed under `evidence/uiux-20261026/`. Preview uses an empty isolated local database, so screenshots deliberately show unavailable data. No synthetic financial values were presented.
- Browser console inspection found extension-origin metadata errors; no application-origin critical error in the inspected log sample.
- Build PASS on the candidate. Build helpers/toolchain unchanged. No source writes outside BrangeCycle.
- The attempted executor HTTP probe to the preview proxy failed with UND_ERR_SOCKET; browser route inspection above succeeded instead. This is not a passing HTTP/API load test.

## Integrity and GitHub reconciliation
The Sites v22 baseline differs from GitHub's `release/brangecycle-0.1.0-rc.6` in dark-default theme/layout/test files, historical evidence and omitted large masters/backups. Runtime source reconciliation is documented in the accompanying manifest. Root GitHub application and other draft work are preserved; the review branch updates `sites-current/` from this known hosted baseline and this bounded UI change. Do not claim root and hosted apps are interchangeable.

## Remaining limitations and release decision
**GO for bounded private owner review; NO-GO for public launch or main merge.** No public access/indexing change authorized.

Unresolved: full cross-browser/touch/physical iPhone/Android/iPad review, rendered accessibility/contrast audit, dark responsive matrix, real-data browser regression and chart interaction/CSV review on the candidate, production CWV/performance comparison, source redistribution rights, autonomous trigger and hosting recovery/restore evidence. D1 recovery and isolated integration are separate technical priorities; this UI work does not close them. Existing dependency/security gates remain separate and are not rescanned here.

Before/after screenshots are local browser captures, not production captures. Build/browser pass does not establish production D1 recovery, economic freshness, scheduler autonomy or complete accessibility compliance.
