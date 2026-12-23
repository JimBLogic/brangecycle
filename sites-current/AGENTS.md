# BrangeCycle UI requirements

Design phone-first, then tablet and desktop/TV widths. Use fluid sizing, progressive min-width queries and content-driven heights. Support 320 CSS pixels, portrait/landscape, larger text, keyboard and coarse pointers. Confine intentional horizontal scrolling to labelled navigation, charts or tables; the document must not overflow.

Keep interaction immediate. Never delay navigation for decoration. Reuse responsive assets, system fonts and the shared OrangePulse, without animation packages, sounds, vibration or telemetry. OrangePulse is an external diffuse halo with a transparent centre, one active marker and a brief static reduced-motion alternative. Keep accessible focus independent.

Preserve original paired summit and planet panoramas. Phone portrait keeps copy above the scene; larger screens may use a theme-specific contrast veil. Retain newer transparent scenes elsewhere. Do not change model/data/API contracts for cosmetic work.

Record actual QA coverage, not assumptions about iOS, Safari, consoles or physical hardware. No production deployment or other repository changes without explicit user authorization. A Sites save-only candidate is reviewable; it is not a release.
