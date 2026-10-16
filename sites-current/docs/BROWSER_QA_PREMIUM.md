# Browser verification — PENDING

Run only through the supported browser workflow. Sites SKILL.md says: "If `$control-browser` is unavailable, skip browser QA". No compatible controller was exposed in the managed environment. Do not substitute HTTP status or SVG source inspection for these checks.

Matrix: 375, 768, 1280 and 1440 CSS pixels × ES/EN × dark/light (16 combinations). Inspect Home, Cycle, Signals, a monthly signal, a daily signal, a quarterly signal, Radar, Data Status, both learning tracks and About.

1. Fresh theme preference: remove only brangecycle:theme, preserve Radar. With a light operating system, first paint must be dark. Choose light using the sun button, reload and navigate; light must persist. Choose dark using the moon. Test blocked storage, storage clear in a second tab and rapid repeated toggles.
2. Record console/hydration errors and failed network requests. Test reduced motion. Check layout shift rather than assuming width/height alone prevents it.
3. At each width verify Y labels, first/intermediate/last X labels, units, date frequency, UTC period conventions and no page overflow. Resize without reload; labels should remain physical-size, with three ticks on narrow charts where possible.
4. Use mouse, touch and keyboard arrows/Home/End on the date slider. Confirm the selected last observation, table, series labels and accessible description. Inspect empty, single-point, constant, negative, tiny/large value and irregular-date fixtures in isolation.
5. Compare matching-frequency signals from one identified edition. Inspect original dates and base values. Download CSV of the selected range; recompute every normalized value from raw/base values. Test a restricted second series: export must be withheld.
6. Verify missing monthly and quarterly periods break lines; daily threshold is explicitly disclosed. No fabricated dates or values.
7. Check focus visibility, 44px controls, navigation, 200% zoom and screen-reader names. Run axe or the established accessible testing stack if available; record actual results and limitations.
8. Check image identity: mountain on Home, planet for Bitcoin, small classic citadel only in About, distinct compact motifs. Confirm both themes without duplicated decoration.
9. Record screenshots before/after on the actual candidate, marking version, route, viewport and theme. Do not label v22 screenshots as the candidate.
10. Read health/status before and after. Rendering and theme checks must not create a job, edition or change event, or call live providers.

Production D1 is not a visual-test fixture. Never trigger ingestion or alter stored observations for this matrix.
