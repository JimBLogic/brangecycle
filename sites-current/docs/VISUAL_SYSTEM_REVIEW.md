# Visual system 1.2 — clarity first

2026-10-15. Source and asset review; not browser visual certification.

The interface uses black, grey, white and restrained orange. Reading and evidence take precedence over illustrations. Container width is capped at 1200px, copy at 72ch where applicable; shared card radii are 12px with no ornamental shadows. Main section spacing is 48px desktop / 32px mobile. Headers allocate more width to copy. Financial values use tabular figures.

Learning cards now use numbered paths instead of repeating illustrations. Headers retain one meaningful image, with compact emblems for operational sections. Images have no added orange frame or shadow. Changelog is typographic. Links, focus rings, status text and source disclosure remain accessible in the source; full keyboard and screen-reader journeys await browser QA.

The light theme orange changed to #AD4900 to meet 4.5:1 across the three reviewed surfaces; dark orange remains #F7931A. The 24 calculated text/surface combinations have a minimum ratio of 4.89:1. These are palette calculations, not a claim that every rendered state passes WCAG.

Validation: 78 automated tests, TypeScript check, 168 decoded asset variants with dimensions, formats, hashes and per-file budgets. See evidence/visual-system-assets.json and evidence/visual-system-tests.tap. Largest image is 254436 bytes. Stored variant totals are not a page download estimate. Both theme layers can load to enable switching; responsive sizes and low-priority lazy compact assets limit cost. Browser network scheduling, LCP, CLS, zoom, mobile overflow and perceived smoothness remain unmeasured.

Backend formulas, data sources, persistence and 40–70 interpretations were not changed. Existing public-release blockers remain. Native Sites source is canonical; the earlier private GitHub draft PR was not refreshed in this pass.
