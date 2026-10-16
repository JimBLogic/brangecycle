# Premium refinement — private draft, 16 October 2026

Status: implemented source candidate, NOT validated for deployment. The live private Site remains v22. The recovery status and full acceptance checklist are in PR6_RECOVERY_AND_LAUNCH_READINESS.md; machine-readable results are in evidence/pr6-recovery-20261016.json.

## Verified baseline and divergence

Sites v22 source is 78a7224fc921dd2e04fa5a97c210b3236f500338. GitHub release parent is 4b6acca4a4aa2183672ad05405be9664bd63c2f1; PR1 remains DRAFT. The existing sites-current mirror was v21, while the root separately contains security/toolchain and other features. Initial hash comparison found 617 matching files, eight differing files and 39 local files absent from the mirror (mostly previously excluded bulk history). This candidate preserves every root path and existing raster asset.

## Verified defects and source changes

- CSV lacked edition/provider metadata and exported a different scope than the selected chart view. A shared chart-view model now supplies plot, table, inspector and view CSV; original values, source dates, base values and provenance travel together. Both series must have redistribution permission. API CSV keeps its initial four columns and adds metadata.
- Period-aligned normalization discarded the second series original date. It is retained alongside the aligned plot period.
- Monthly/quarterly missing periods could be joined under day thresholds. Calendar-period segmentation now breaks these gaps. The inherited daily eight-calendar-day threshold is disclosed; it is not a certified market calendar.
- Rate differences labelled percent are now percentage points. Level growth percentages remain a separate calculation.
- A failed attempt without a snapshot could say an edition was stored. It now says no associated edition; an associated ID alone does not assert a newly created edition.
- Impossible calendar dates, reversed query bounds and duplicate selectors are rejected.
- One baseline test was time-dependent on a fixed scheduler attestation. Its render clock is fixed, with a separate explicit expiry regression. Runtime attestation logic is unchanged.

## Design choices, not objective defect claims

Main charts measure their container, reduce tick count on narrow widths, retain original observations and show labelled fitted/zero scales. Mini charts gain axis values, period labels, units and frequency. Selection remains available by pointer, touch and keyboard range input; a data table is available. More than 80 points omit redundant point markers while retaining the full line and selection.

Cards, table spacing, control boundaries, numeric alignment and mobile toolbar wrapping are more consistent. Chart and control contrast use separate neutral tokens; 36 source-token combinations were calculated successfully. This is not a rendered WCAG pass.

Two original inline SVG motifs distinguish provenance and Radar. Theme tokens adapt them without another image request. Mountain, planet, cyclical header and citadels remain; Gondor stays small in About. No new raster payload or dependency was added. The 160ms/reduced-motion theme behavior remains; dark is default and explicit light persists.

## Economics and interpretive content

No formula, weight, model input, observation or conditional interpretation algorithm changed. The 124-entry educational catalogue remains in source; the current observed-composition reading remains distinct and is not replaced by canned predictions. The v21 UI had intentionally stopped presenting that catalogue as a current diagnosis. No independent economic validation or forecasting claim is made.

## Executed validation and limitations

The fresh baseline gave 97/98 tests and lint with zero errors/two inherited vendor warnings. A 12-read HTTP sample reproduced multi-second private end-to-end latency without errors; small-sample figures are in evidence/premium-baseline-summary.json. There is no measured after result, bundle improvement, rendering-cost or Core Web Vitals claim.

Candidate test and typecheck reruns were launched but the executor disconnected. The first typecheck identified a DOM append overload; it was changed to appendChild. Its rerun, the final tests, lint and build are UNCONFIRMED. Eleven regression cases were added; none are claimed passed. Local source and GitHub checkpoint byte parity must be rechecked after recovery.

No ingestion, migration, refresh, schedule, D1 overwrite, root application change, default-branch merge or public publication occurred. This candidate is NOT deployed. SOURCE_SYNC_MANIFEST.json remains historical v21 evidence; see PREMIUM_REFINEMENT_MANIFEST.json.

## Required continuation

Use the dedicated GitHub branch, preserve PR1, and reread the latest private Site before any source sync. Inspect the actual diff, run tests/typecheck/lint/build, and close any failures. Compare immutable stored snapshots and raw/normalized CSV to the same edition using read-only endpoints. Measure before/after under identical conditions. Complete the browser procedure in BROWSER_QA_PREMIUM.md where a supported controller exists. Validation does not schedule a deployment. Keep this task unmerged and undeployed; any later authorized private handoff must use the exact validated source and record its returned version and readback.

## Remote CI guard

The existing root .github/workflows/brangecycle-manual-qa.yml explicitly prohibits dispatch or its marker until the account Actions $0 hard billing stop is independently verified. That state was not verified in this turn. No marker or workflow modification was made, and no remote CI was launched. Preserve this guard during recovery.

## Recovery of the interrupted draft

Three display/data-selection defects were corrected: leap-day range anniversaries, quarterly annual alignment across date conventions, and constant mini-chart scales. Eight pure-function cases passed in orchestration V8 after explicit type syntax erasure; three pre-fix cases reproduced failures. Nine unchanged-theme probes passed with in-memory document/storage/event stand-ins. These are limited algorithm checks, not Node, TypeScript, React, browser or production-build results. One added React SSR regression remains unexecuted. Full validation and exact v22 source parity are still BLOCKED by the offline executor.

The root, economic model, database source, public assets, private indexing boundary and Actions billing guard retain their recovery-parent hashes. No merge, deployment, indexing change, D1 operation or automation change occurred. Issue #7 remains gated on completing baseline validation; no Phase 2 branch or PR has been created.
