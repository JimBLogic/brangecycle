# Phase IV operational candidate — 15 October 2026

See DATA_OPERATIONS_RUNBOOK.md, DATA_STATUS_EXPLAINED.md and TWO_DAY_SILENCE_ROOT_CAUSE.md. 98 automated tests pass, typecheck passes, lint has zero errors and two unchanged vendor warnings. Private runtime v19 deployed: 9 operational HTTP checks plus all 16 visual-baseline HTTP checks PASS. A real manual intake made 15 requests, validated 20 series and saved edition bc-851cad5feec29d62328b28ab; native D1 readback confirms 3 jobs, 2 editions and 17 events. Autonomous ingestion is not proven. Autonomous scheduling is BLOCKED_PENDING_HOST_TRIGGER; weekly QA supervises only. Earlier counts below are historical.

# Release changelog

## Visual system 1.2 — 2026-10-15

- Simplified learning cards and removed the semantically unrelated download image from changelog.
- Preserved mountain, planet and circular citadel track headers; retained classic citadel as an About miniature.
- Unified spacing, restrained cards, typography and header sizing; removed ornamental orange image shadows.
- Changed theme transition to a 160ms light-layer fade over an opaque base; reduced text animation and handled already-cached images.
- Centralized responsive art sizing and compact lazy/low-priority loading; added small classic-citadel derivatives.
- Aligned vector/social identity v4 with orange range and theme-aware Cycle; improved light-orange contrast.
- Passed 78 automated tests, typecheck, 168 asset checks and 24 palette contrast calculations. Browser visual/accessibility/performance QA remains blocked. Hosted HTTP verification passed all 16 checks, including 64 exact asset hashes/MIME types; evidence/hosted-visual-system.json records the tested deployment.
- No change to economic calculations, data collection, persistence, access audience or scheduling.
